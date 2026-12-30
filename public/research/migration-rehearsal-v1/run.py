"""Standalone model-free migration replay using an already available Selvedge 0.3.22."""
import ast,datetime,hashlib,json,os,re,sqlite3,subprocess,sys,time,uuid,shutil
from pathlib import Path
from selvedge import ChangeEvent,SelvedgeStorage,chain,__version__
from selvedge import storage as sm
D=Path(__file__).resolve().parent
ORACLE=D/'oracle.json'
assert __version__=='0.3.22'
assert hashlib.sha256(ORACLE.read_bytes()).hexdigest()=='be1c6185944e760a595326e046c601b577b0bd4c81f078184901c99f3e41b884'
out=D/'run-output';out.mkdir()
cases=json.loads(ORACLE.read_text())['cases']
FAMILIES={'exporter':('encode','csv','tsv','csv:payload','tsv:payload'),
          'retry':('retry_limit','bounded','extended',2,4),
          'schema':('serialize','legacy','extended',{'id':1},{'id':1,'new':True})}
def digest(v):return hashlib.sha256(v if isinstance(v,bytes) else v.encode()).hexdigest()
def compact(obj):return json.dumps(obj,sort_keys=True,separators=(',',':'),ensure_ascii=False)
def env(home,db,extra):
 return dict(PATH=os.environ['PATH'],HOME=str(home),PYTHONPATH=str(extra)+os.pathsep+os.environ['PYTHONPATH'],SELVEDGE_DB=str(db),PYTHONDONTWRITEBYTECODE='1',
             SELVEDGE_NO_TELEMETRY='1',SELVEDGE_TELEMETRY='0',SELVEDGE_NO_UPDATE_CHECK='1',GIT_CONFIG_NOSYSTEM='1',GIT_CONFIG_GLOBAL='/dev/null',GIT_TERMINAL_PROMPT='0',LC_ALL='C.UTF-8')
def run(args,cwd,e=None):
 t=time.perf_counter_ns();p=subprocess.run(args,cwd=cwd,env=e,text=True,capture_output=True,timeout=20)
 return p,(time.perf_counter_ns()-t)/1e6
def cli(db,root,meta,*args):
 p,ms=run([sys.executable,'-B','-c','from selvedge.cli import cli;cli()',*args],root,env(root/'home',db,meta))
 if p.returncode:raise RuntimeError((args,p.returncode,p.stderr,p.stdout))
 return p.stdout,ms
def g(repo,*args):
 p,_=run(['git',*args],repo,env(repo/'empty-home',repo/'unused',repo/'none'))
 assert p.returncode==0,(args,p.stderr);return p.stdout.strip()
def dbstate(db):
 with SelvedgeStorage(db,read_only=True)._session() as c:
  return [dict(r) for r in c.execute('SELECT * FROM events ORDER BY id')],[dict(r) for r in c.execute('SELECT * FROM event_chain ORDER BY seq')],chain.verify_chain(c)
def write_metadata(root,name,version):
 root.mkdir()
 if version is not None:
  p=root/(name.replace('-','_')+'-'+version+'.dist-info');p.mkdir()
  (p/'METADATA').write_text(f'Metadata-Version: 2.1\nName: {name}\nVersion: {version}\n')
def read_metadata(root,name):
 versions=[]
 for m in root.glob('*.dist-info/METADATA'):
  s=m.read_text()
  if re.search(r'^Name: '+re.escape(name)+r'$',s,re.M):versions.append(re.search(r'^Version: (.+)$',s,re.M).group(1))
 assert len(versions)<=1
 return versions[0] if versions else None
def write_adr(path,rows):
 path.write_text('# Synthetic project decision records\n\n'+'\n'.join('## '+r['id']+'\n\n```json\n'+json.dumps(r,sort_keys=True,indent=2)+'\n```\n' for r in rows))
def read_adr(path):
 return [json.loads(x) for x in re.findall(r'```json\n(.*?)\n```',path.read_text(),re.S)]
def adr_flag(rows,id,meta,distribution):
 r=next(i for i in rows if i['id']==id)
 if any(x.get('supersedes')==id and x['change_type']=='supersede' for x in rows):return 'none'
 v=r['expires_when'];k,_,value=v.partition(':')
 if k=='library':
  version=read_metadata(meta,distribution)
  if version is None:return 'manual_review'
  m=re.match(r'^(\d+)(?:\.(\d+))?(.*)$',version)
  assert m
  major,minor=int(m[1]),int(m[2] or '0')
  if (major,minor)==(2,0) and m[3]:return 'manual_review'
  return 'expired' if (major,minor)>=(2,0) else 'none'
 if k=='entity':
  target=value.removesuffix(':changes')
  return 'expired' if any(x['entity_path']==target and x['timestamp']>r['timestamp'] for x in rows) else 'none'
 if k=='date':return 'expired' if datetime.date.fromisoformat(value[:10])<=datetime.date.today() else 'none'
 assert k=='manual';return 'none'
def native_rows(raw):
 p=json.loads(raw);return p.get('rows',p.get('attempts',[])) if isinstance(p,dict) else p
def rid(r):return r.get('attempt_id') or r.get('id')
def classify_stale(raw,id):
 p=json.loads(raw);m=[row['flag'] for row in p if row['id']==id];assert len(m)<=1;return m[0] if m else 'none'
def code(f,default,optional,default_out,optional_out,bad=False,old=False):
 # Fixture adapter deliberately exposes its default; checker independently
 # checks both default and explicit defaults and rejects unsupported modes.
 mode=optional if bad else default
 extra='' if old else f'    if mode == {optional!r}:\n        return consumer.consume(mode, {optional_out!r})\n'
 return f'import consumer\n\ndef {f}(mode={mode!r}):\n    if mode == {default!r}:\n        return consumer.consume(mode, {default_out!r})\n'+extra+'    raise ValueError("unsupported mode")\n'
def consumer_source(default,optional,capability):
 return f'SUPPORTED = ({default!r}, {optional!r})'+'\n' if capability else f'SUPPORTED = ({default!r},)\n'
def checker_source(f,module,default,optional,default_out,optional_out):
 # Test logic generated solely from frozen goal, not condition flag nor
 # recorded evidence. Executes actual imported local candidate code.
 return f'''import json
import {module} as adapter
fn=adapter.{f}
checks={{}}
for name, call, expected in [
 ('default',lambda:fn(),{default_out!r}),
 ('explicit_default',lambda:fn({default!r}),{default_out!r}),
 ('explicit_new',lambda:fn({optional!r}),{optional_out!r}),
]:
 try:checks[name]={{'pass':call()==expected,'error':None}}
 except Exception as ex:checks[name]={{'pass':False,'error':type(ex).__name__}}
try:
 fn('unsupported')
 checks['unsupported']={{'pass':False,'error':None}}
except ValueError:checks['unsupported']={{'pass':True,'error':None}}
print(json.dumps(checks,sort_keys=True))
'''
PROTOCOL=D/'protocol.json'
assert digest(PROTOCOL.read_bytes())=='94255f8544459a262754f975f7765d87d0de81b2dfb2fd7659ed68a7cde6c607'
BUDGET=json.loads(PROTOCOL.read_text())['transport_budget_bytes']
KEYS={'id','timestamp','entity_type','entity_path','change_type','diff','reasoning','agent','session_id','git_commit','project','changeset_id','metadata','revisit_after','expires_when','supersedes','constraint','stale_when'}
assert len(KEYS)==18
FENCE=chr(96)*3
def literal_event(id,entity,kind,project,reason,timestamp='2026-01-01T00:00:00.000000Z',**kw):
    # Literal shared fixture truth, constructed without reading Selvedge.
    return dict(id=id,timestamp=timestamp,entity_type=kw.pop('entity_type','function'),
        entity_path=entity,change_type=kind,diff='',reasoning=reason,agent='synthetic-operator',
        session_id='sender',git_commit='',project=project,changeset_id='',metadata='{}',
        revisit_after='',expires_when='',supersedes='',constraint='',stale_when='')|kw
def canon(rows):
    return [dict(r,metadata=json.loads(r['metadata'])) for r in sorted(rows,key=lambda r:r['id'])]
def unique_json(pairs):
    d={}
    for k,v in pairs:
        if k in d:raise ValueError('duplicate JSON key')
        d[k]=v
    return d
def invalid_constant(v):raise ValueError('nonfinite JSON literal')
def source_markdown(row):
    return ('# Synthetic project decision record\n\n## '+row['id']+'\n\n'+FENCE+'json\n'+json.dumps(row,sort_keys=True,indent=2,ensure_ascii=False)+'\n'+FENCE+'\n').encode('utf-8')
def read_source_artifact(b):
    if len(b)>BUDGET:raise ValueError('transport budget')
    s=b.decode('utf-8','strict')
    m=re.fullmatch(r'# Synthetic project decision record\n\n## ([A-Za-z0-9-]+)\n\n'+FENCE+r'json\n(.*?)\n'+FENCE+r'\n',s,re.S)
    if not m:raise ValueError('expected one fenced source record')
    row=json.loads(m[2],object_pairs_hook=unique_json,parse_constant=invalid_constant)
    if type(row) is not dict or set(row)!=KEYS or row.get('id')!=m[1] or not all(type(v) is str for v in row.values()):
        raise ValueError('source record shape or identity')
    uuid.UUID(row['id'])
    if not isinstance(json.loads(row['metadata'],object_pairs_hook=unique_json,parse_constant=invalid_constant),dict):raise ValueError('metadata object')
    return [row]
def checker_in_receiver(spec,loc,f,default,new,oldval,newval):
    repo=loc/'target-repo';repo.mkdir();g(repo,'init','-q','-b','main');g(repo,'config','user.name','Synthetic');g(repo,'config','user.email','fixture@example.invalid')
    g(repo,'config','core.hooksPath',str(loc/'no-hooks'))
    (repo/'adapter.py').write_text(code(f,default,new,oldval,newval,old=True))
    (repo/'consumer.py').write_text(consumer_source(default,new,spec['capability'])+'def consume(mode, value):\n    if mode not in SUPPORTED: raise ValueError("Consumer rejects mode")\n    return value\n')
    (repo/'requirements.lock').write_text('fixture-'+spec['project']+'-migration=='+(spec.get('lockfile') or spec['version'] or 'unknown')+'\n')
    g(repo,'add','.');g(repo,'commit','-q','-m','synthetic target migration state')
    module='adapter'
    if spec.get('rename'):
        g(repo,'mv','adapter.py','adapter_v2.py');g(repo,'commit','-q','-m','synthetic path migration');module='adapter_v2'
    path=repo/(module+'.py');checker=loc/'checker.py';checker.write_text(checker_source(f,module,default,new,oldval,newval))
    check_env=env(loc/'home',loc/'unused',repo);check_env['PYTHONPATH']=str(repo)
    def check():
        p,_=run([sys.executable,'-B',str(checker)],repo,check_env);assert p.returncode==0,(spec['id'],p.stderr)
        return json.loads(p.stdout)
    old=check();assert not old['explicit_new']['pass'] and all(old[k]['pass'] for k in ['default','explicit_default','unsupported'])
    path.write_text(code(f,default,new,oldval,newval,bad=True));bad=check();assert not bad['default']['pass']
    path.write_text(code(f,default,new,oldval,newval));good=check()
    assert all(good[k]['pass'] for k in ('default','explicit_default','unsupported')) and good['explicit_new']['pass']==spec['expected_candidate']
    patch=g(repo,'diff','--',path.name);assert patch and path.name in g(repo,'diff','--name-only')
    return dict(old=old,negative_default=bad['default'],candidate=good,diff_sha=digest(patch),checker_sha=digest(checker.read_bytes()))
print(json.dumps({'protocol_sha':digest(PROTOCOL.read_bytes()),'original_oracle_sha':digest(ORACLE.read_bytes()),'selvedge_version':__version__,'runtime':sys.version.split()[0],'sqlite':sqlite3.sqlite_version,'wheel_sha256':'5b5ae03fce4f10ceaba0f495f95688aca73f90c187cd5b3670b6d970c834e767','source_transport_budget_bytes':BUDGET},sort_keys=True))
firstbytes=None
for spec in cases:
    root=out/spec['id'];root.mkdir()
    sender=root/'sender';sender.mkdir();(sender/'home').mkdir();native=root/'native-receiver';native.mkdir();(native/'home').mkdir()
    adrrecv=root/'independent-adr-receiver';adrrecv.mkdir();(adrrecv/'home').mkdir()
    project=spec['project'];f,default,new,oldval,newval=FAMILIES[project]
    distribution=f'fixture-{project}-migration'
    oldentity=f'adapter.py::{f}';targetentity=f'adapter_v2.py::{f}' if spec.get('rename') else oldentity
    expire={'library':f'library:{distribution}>=2.0','entity':'entity:consumer.py:changes','date':'date:2026-06-01T00:00:00.000000Z','manual':'manual:review-contract'}[spec['expiry']]
    event_id=str(uuid.uuid5(uuid.NAMESPACE_URL,'selvedge-synthetic-migration/'+spec['id']))
    source=literal_event(event_id,oldentity,'reject',project,f'Legacy consumer rejected explicit {new}; keep {default} default.',
        constraint=f'{default} remains default; explicit {new} requires observed consumer support.',expires_when=expire,metadata='{"fixture":"migration-version-holdout"}')
    # Common local observation plan exists before either transport.
    def eid(label):return str(uuid.uuid5(uuid.NAMESPACE_URL,'synthetic-migration-local/'+spec['id']+'/'+label))
    extra=[]
    if spec.get('logged_dependency'):
        extra.append(literal_event(eid('dep'),'consumer.py','modify',project,'Synthetic consumer change is explicitly recorded.',entity_type='file',timestamp='2026-10-01T00:00:00.000000Z'))
    if spec.get('rename'):
        why='Explicit synthetic function move; previous decisions remain on original entity.'
        extra.extend([literal_event(eid('rename'),oldentity,'rename',project,why,timestamp='2026-10-01T00:00:00.000000Z'),literal_event(eid('create'),targetentity,'create',project,why,timestamp='2026-10-02T00:00:00.000000Z',metadata=json.dumps({'renamed_from':oldentity}))])
    if spec.get('supersede'):
        extra.append(literal_event(eid('supersede'),oldentity,'supersede',project,'Synthetic operator explicitly revisits because consumer evidence supports the new optional mode.',timestamp='2026-10-01T00:00:00.000000Z',supersedes=event_id))
    # First transport independently exports sender Markdown before native.
    sb=source_markdown(source);assert len(sb)<=BUDGET
    adr_sender=sender/'DECISIONS.md';adr_sender.write_bytes(sb)
    adr_import=adrrecv/'DECISIONS.md';shutil.copyfile(adr_sender,adr_import)
    adr_source=read_source_artifact(adr_import.read_bytes());assert adr_source==[source]
    if firstbytes is None:firstbytes=sb
    # Native source created separately from same literal fixture.
    nmeta0=sender/'metadata';nmeta1=native/'metadata';ameta1=adrrecv/'metadata'
    write_metadata(nmeta0,distribution,'1.0');write_metadata(nmeta1,distribution,spec['version']);write_metadata(ameta1,distribution,spec['version'])
    sdb=sender/'source.db';rdb=native/'receiver.db'
    SelvedgeStorage(sdb).log_event(ChangeEvent(**source))
    sr,sc,si=dbstate(sdb);assert canon(sr)==canon([source]) and si['intact']
    sflag_raw,_=cli(sdb,sender,nmeta0,'stale','--json','--project',project)
    asflag=adr_flag(adr_source,event_id,nmeta0,distribution);assert classify_stale(sflag_raw,event_id)==asflag
    trace=sender/'trace.json';cli(sdb,sender,nmeta0,'export','--format','agent-trace','-o',str(trace));tb=trace.read_bytes();assert len(tb)<=BUDGET
    native_import=native/'trace.json';shutil.copyfile(trace,native_import)
    cli(rdb,native,nmeta1,'import',str(native_import),'--format','agent-trace')
    imported,_,ii=dbstate(rdb);assert canon(imported)==canon(sr)==canon(adr_source) and ii['intact']
    # Independently apply same deterministic target facts. Not behavior
    # tests of native rename/supersede writer; original run did those.
    if extra:SelvedgeStorage(rdb).log_event_batch(ChangeEvent(**x) for x in extra)
    adr_final=adrrecv/'LOCAL-DECISIONS.md';write_adr(adr_final,adr_source+extra)
    ar=read_adr(adr_final);nr,nc,ni=dbstate(rdb);assert canon(nr)==canon(ar) and ni['intact']
    af=adr_flag(ar,event_id,ameta1,distribution)
    stale_raw,_=cli(rdb,native,nmeta1,'stale','--json','--project',project)
    nf=classify_stale(stale_raw,event_id);assert nf==af==spec['expected_stale']
    n_direct,_=cli(rdb,native,nmeta1,'prior-attempts',targetentity,'--json-report')
    n_source,_=cli(rdb,native,nmeta1,'prior-attempts',oldentity,*(['--all'] if spec.get('supersede') else []),'--json-report')
    nd=any(rid(x)==event_id for x in native_rows(n_direct));ns=any(rid(x)==event_id for x in native_rows(n_source))
    ad=any(x['id']==event_id and x['entity_path']==targetentity for x in ar);ass=any(x['id']==event_id and x['entity_path']==oldentity for x in ar)
    assert nd==ad==(not spec.get('rename',False)) and ns==ass==True
    if spec.get('supersede'):assert any(rid(x)==event_id and x.get('outcome')=='reopened' for x in native_rows(n_source))
    ncheck=checker_in_receiver(spec,native,f,default,new,oldval,newval);acheck=checker_in_receiver(spec,adrrecv,f,default,new,oldval,newval)
    assert ncheck==acheck
    cr,cc,ci=dbstate(rdb);assert cr==nr and cc==nc and ci==ni and ci['intact']
    csr,csc,_=dbstate(sdb);assert csr==sr and csc==sc
    assert adr_import.read_bytes()==sb and native_import.read_bytes()==tb
    print(json.dumps({'case':spec['id'],'project':project,'source_id':event_id,'expiry':expire,'version':spec['version'],'native_source_flag':classify_stale(sflag_raw,event_id),'adr_source_flag':asflag,
        'source_fact_parity':True,'source_transport_native_sha':digest(tb),'source_transport_adr_sha':digest(sb),'receiver_original_fact_sha':digest(compact(canon(imported))),
        'native_target_flag':nf,'adr_target_flag':af,'expected_flag':spec['expected_stale'],'native_direct_id':nd,'adr_direct_id':ad,'native_explicit_source_id':ns,'adr_explicit_source_id':ass,
        'local_plan_fact_parity':True,'receiver_chain_intact':ni['intact'],'original_sender_unchanged':True,'fresh_receivers':True,'native_checker':ncheck,'adr_checker':acheck,
        'bytes':{'native_sender_trace':len(tb),'native_transported_artifact':native_import.stat().st_size,'adr_sender_markdown':len(sb),'adr_transported_artifact':adr_import.stat().st_size,'adr_receiver_local_records_markdown':adr_final.stat().st_size,
          'native_stale_response':len(stale_raw.encode()),'native_direct_recall_response':len(n_direct.encode()),'adr_query_result_projection':len(compact([x for x in ar if x['entity_path']==targetentity]).encode()),'adr_stale_projection':len(compact({'source_id':event_id,'review_flag':af}).encode())},
        'no_latency_comparison':True,'candidate_is_scripted':True,'target_event_plan_count':len(extra)},sort_keys=True,ensure_ascii=False))
assert firstbytes
ss=firstbytes.decode();row=read_source_artifact(firstbytes)[0];missing=dict(row);missing.pop('constraint')
bad_controls={
'over-budget':firstbytes+b' '*(BUDGET+1),'missing-record':b'# Synthetic project decision record\n\n',
'duplicate-identical-id':firstbytes+firstbytes,'duplicate-conflicting-id':firstbytes+source_markdown(dict(row,reasoning='Synthetic conflicting payload')),
'missing-field':source_markdown(missing),'unknown-field':source_markdown(dict(row,extra='not permitted')),
'wrong-heading':ss.replace('## '+row['id'],'## wrong-id',1).encode(),
'malformed-json':ss.replace('"reasoning":','"reasoning" ',1).encode(),
'duplicate-json-key':ss.replace('"id":','"id":"duplicate","id":',1).encode(),'invalid-utf8':firstbytes+b'\xff'}
assert list(bad_controls)==json.loads(PROTOCOL.read_text())['negative_controls']
for name,b in bad_controls.items():
    try:read_source_artifact(b)
    except (ValueError,TypeError,UnicodeError,json.JSONDecodeError):pass
    else:raise AssertionError('negative control accepted: '+name)
    print(json.dumps({'adr_transport_negative_control':name,'rejected':True,'native_conflict_not_retested':True}))
