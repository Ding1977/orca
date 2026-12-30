import os,sys,ssl,socket,subprocess as sp,threading,hashlib,json,tempfile,re,itertools,shutil,base64
from pathlib import Path as P
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from concurrent.futures import ThreadPoolExecutor
def failure(kind,error,tb):
    import traceback
    print(kind.__name__,[f.lineno for f in traceback.extract_tb(tb) if f.filename.endswith('check.py')],getattr(error,'returncode',None),getattr(error,'errno',None))
sys.excepthook=failure
mac=sys.platform=='darwin'
win=sys.platform=='win32'
root=P(tempfile.mkdtemp()).resolve()
exe=root/('check.exe' if win else 'check')
run=lambda *a,**kw:sp.run(a,capture_output=True,check=True,timeout=60,**kw).stdout
def digest(b):return hashlib.sha256(b).hexdigest() if b is not None else '-'
if not (mac or win):
    exe=P.home()/'antigravity'
    assert os.environ['DBUS_SESSION_BUS_ADDRESS'].startswith('unix:path='+str(P.home()))
    assert 'org.freedesktop.secrets' not in run('busctl','--user','list').decode()
cert=root/'cert.pem'
key=root/'key.pem'
run('/opt/homebrew/opt/openssl@3/bin/openssl' if mac else 'openssl','req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=fixture.invalid','-addext','subjectAltName=DNS:*.googleapis.com,DNS:*.google.com,DNS:*.googleusercontent.com,DNS:*.google,DNS:*.googleapis.com.cn,DNS:fixture.invalid','-keyout',str(key),'-out',str(cert))
ctx=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
ctx.load_cert_chain(cert,key)
ids=[n+s for n in 'SPN' for s in 'lu']
def tok(i,expired=False):
    return json.dumps(dict(auth_method='consumer',id_token_email=i+'@example.invalid',unified=i.endswith('u'),token=dict(access_token='fixture-access-'+i,refresh_token='fixture-refresh-'+i,token_type='Bearer',expiry=('2020' if expired else '2035')+'-01-01T00:00:00Z'))).encode()
class Stub(BaseHTTPRequestHandler):
    def log_message(self,*a):pass
    def do_CONNECT(self):
        self.send_response_only(200)
        self.end_headers()
        with ctx.wrap_socket(self.connection,server_side=True) as s: Stub(s,self.client_address,self.server)
    def do_POST(self):
        data=self.rfile.read(int(self.headers.get('Content-Length','0')))
        auth=self.headers.get('Authorization','')
        answer={}
        method=self.path.split('?')[0].split('/')[-1].split(':')[-1]
        if re.fullmatch('[a-zA-Z]{3,60}',method):self.server.events.append(method+':'+next((i for i in ids if auth.endswith('-'+i)),'none'))
        for name in ['generateContent','GenerateContent','loadCodeAssist','fetchAvailableModels','retrieveUserQuotaSummary','userinfo','onboardUser','token','revoke','Stream','stream','Chat','chat','Configs','Trajectory']:
            if name in self.path:self.server.events.append(name)
        if b'fixture-code' in data:
            self.server.events.append('exchange')
            answer=dict(access_token='fixture-new-Nu',refresh_token='fixture-refresh-Nu',token_type='Bearer',expires_in=3600)
        if 'fetchLicenses' in self.path:answer=dict(licenses=[dict(licenseType='FREE',licenseLocation='global',name='fixture',type='FREE')])
        if 'userinfo' in self.path:answer=dict(email='N@example.invalid',sub='1234567890',id='1234567890')

        for i in ids:
            if ('fixture-refresh-'+i).encode() in data:
                self.server.events.append('renew:'+i)
                answer=dict(access_token='fixture-new-'+i,token_type='Bearer',expires_in=3600)
            for k in ['access','new']:
                if auth=='Bearer fixture-'+k+'-'+i:
                    self.server.events.append(k+':'+i)
                    if 'retrieveUserQuotaSummary' in self.path:self.server.events.append('quota:'+i)
                    with self.server.lock:
                        if self.server.swap:
                            put('D')
                            self.server.swap=False
                            self.server.replaced=True
                        if self.server.barrier:
                            self.server.barrier.wait(timeout=5)
                            self.server.barrier=None
                            self.server.overlap=True
        if 'retrieveUserQuotaSummary' in self.path:answer=dict(groups=[dict(id='fixture',name='Fixture',buckets=[dict(id='fixture-5h',name='Fixture',window='5h',remainingFraction=0.5,resetTime='2035-01-01T00:00:00Z')])])
        if 'loadCodeAssist' in self.path:answer=dict(cloudaicompanionProject='fixture',currentTier=dict(id='free-tier',name='Free'),paidTier=dict(id='free-tier',name='Free'),userTier=dict(id='free-tier',name='Free'),allowedTiers=[dict(id='free-tier',isDefault=True)])
        if 'fetchAvailableModels' in self.path:answer=dict(defaultModelId='gemini-3-flash',models={model:dict(displayName='Fixture',model=model,modelId=model,isRecommended=True,quotaInfo=dict(remainingFraction=0.5,resetTime='2035-01-01T00:00:00Z')) for model in ['gemini-3-flash','gemini-3-pro-high','gemini-3.1-pro-high','gemini-3.5-flash']})
        body=json.dumps(answer).encode()
        self.send_response(200);self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(body)));self.end_headers();self.wfile.write(body)
    do_GET=do_POST
class Local(ThreadingHTTPServer):
    def handle_error(self,*a):self.events.append('transport-error')
import time,queue
home=P.home().resolve()
gem=home/'.gemini'
def acp(args,e,work,info):
    with sp.Popen(args,env=e,cwd=work,stdin=sp.PIPE,stdout=sp.PIPE,stderr=sp.DEVNULL) as p:
        q=queue.Queue()
        def reader():
            for line in p.stdout:q.put(line)
            q.put(None)
        threading.Thread(target=reader,daemon=True).start()
        def rpc(i,method,**params):
            p.stdin.write(json.dumps(dict(jsonrpc='2.0',id=i,method=method,params=params)).encode()+b'\n');p.stdin.flush()
            info.append(method)
            end=time.monotonic()+7
            while True:
                line=q.get(timeout=max(0,end-time.monotonic()))
                if not line:raise EOFError()
                msg=json.loads(line)
                if msg.get('id')==i and 'method' not in msg:
                    if 'error' in msg:info.append(msg['error']['code']);raise ValueError()
                    info.append('ok')
                    return msg['result']
        try:
            rpc(1,'initialize',protocolVersion=1,clientCapabilities={})
            session=rpc(2,'session/new',cwd=str(work),mcpServers=[])
            rpc(3,'session/prompt',sessionId=session['sessionId'],prompt=[dict(type='text',text='hello')])
        except Exception as ex:info.append(type(ex).__name__)
        finally:
            p.stdin.close()
            try:p.wait(1)
            except sp.TimeoutExpired:p.kill()
        return b''
def console(args,e,work,info,logout):
    if mac:
        import pty,fcntl,struct,termios
        fd,slave=pty.openpty()
        fcntl.ioctl(slave,termios.TIOCSWINSZ,struct.pack('HHHH',36,120,0,0))
        p=sp.Popen(args,env=e,cwd=work,stdin=slave,stdout=slave,stderr=slave,start_new_session=True)
        os.close(slave)
        read=lambda:os.read(fd,8192)
        send=lambda b:os.write(fd,b)
        def finish():
            if p.poll() is None:p.kill()
            p.wait();os.close(fd)
    else:
        k=c.WinDLL('kernel32',use_last_error=True)
        H=w.HANDLE
        ri,wi,ro,wo,hpc=H(),H(),H(),H(),H()
        ref=c.byref
        assert k.CreatePipe(ref(ri),ref(wi),None,0) and k.CreatePipe(ref(ro),ref(wo),None,0)
        assert k.CreatePseudoConsole(120+(36<<16),ri,wo,0,ref(hpc))==0
        k.CloseHandle(ri);k.CloseHandle(wo)
        size=c.c_size_t()
        k.InitializeProcThreadAttributeList(None,1,0,ref(size))
        attrs=c.create_string_buffer(size.value)
        assert k.InitializeProcThreadAttributeList(attrs,1,0,ref(size))
        assert k.UpdateProcThreadAttribute(attrs,0,0x20016,hpc,c.c_size_t(c.sizeof(H)),None,None)
        startup=(c.c_uint64*14)()
        startup[0]=112;startup[13]=c.addressof(attrs)
        proc=(H*3)()
        block=c.create_unicode_buffer('\0'.join(key+'='+v for key,v in sorted(e.items()))+'\0')
        assert k.CreateProcessW(None,c.create_unicode_buffer(sp.list2cmdline(args)),None,None,False,0x80400,block,str(work),ref(startup),ref(proc))
        ph=H(proc[0]);k.CloseHandle(H(proc[1]))
        def read():
            buf=c.create_string_buffer(8192);n=w.DWORD()
            return buf.raw[:n.value] if k.ReadFile(ro,buf,8192,ref(n),None) else b''
        def send(b):k.WriteFile(wi,b,len(b),ref(w.DWORD()),None)
        def finish():
            if k.WaitForSingleObject(ph,50)==258:k.TerminateProcess(ph,1)
            k.WaitForSingleObject(ph,2000);k.CloseHandle(ph);k.ClosePseudoConsole(hpc)
            k.CloseHandle(wi);k.CloseHandle(ro);k.DeleteProcThreadAttributeList(attrs)
    out=bytearray()
    def drain():
        try:
            while b:=read():
                out.extend(b)
                if b'\x1b[6n' in b:send(b'\x1b[1;1R')
                if b'\x1b[c' in b:send(b'\x1b[?1;2c')
                if b']11;?' in b:send(b'\x1b]11;rgb:0000/0000/0000\x07')
        except OSError:pass
    threading.Thread(target=drain,daemon=True).start()
    try:
        time.sleep(1.4)
        time.sleep(.6)
        send(b'/logout' if logout else b'hello');time.sleep(.25);send(b'\r');info.append('sent')
        time.sleep(2)
        send(b'\x03');time.sleep(.15);send(b'\x03')
    finally:finish()
    return bytes(out)
def probe(case,slot,repeat,s):
    put('S')
    marker=gem/'antigravity-unified-session'
    if slot=='u':marker.touch()
    else:marker.unlink(missing_ok=True)
    before=native()
    e={**env,'HOME':str(home),'USERPROFILE':str(home),'TERM':'xterm-256color','SSL_CERT_FILE':str(cert),'AGY_UNIFIED_LOGIN':'1','AGY_CLI_FORCE_FILE_TOKEN_STORAGE':'1'}
    work=root/('work'+str(repeat)+slot+case);work.mkdir()
    g=gem
    a=work/'private'/'antigravity-cli'
    if case.startswith('main'):
        e['HOME']=e['USERPROFILE']=str(work)
        g=work/'.gemini';a=g/'antigravity-cli'
    if case=='login':
        g=a.parent;e['GEMINI_HOME']=str(g)
        if slot=='l':e['AGY_UNIFIED_LOGIN']='false'
    a.mkdir(parents=True)
    (a/'cache').mkdir()
    (a/'cache/onboarding.json').write_text(json.dumps(dict(onboardingComplete=True,consumerOnboardingComplete=True,enterpriseOnboardingComplete=True)))
    (a/'settings.json').write_text(json.dumps(dict(trustedWorkspaces=[str(work)])))
    (a/'installation_id').write_text('11111111-2222-4333-8444-555555555555')
    file=a/('antigravity-oauth-token'+('-unified' if slot=='u' else ''))
    if slot=='u':(a/'antigravity-oauth-token-unified-session').touch()
    if case!='login':file.write_bytes(tok('P'+slot,case.endswith('expired')))
    args=[str(exe),'--gemini_dir',str(g),'--app_data_dir',os.path.relpath(a,g)]
    if case.startswith('main'):args=[str(exe)]
    if case=='control':del e['AGY_CLI_FORCE_FILE_TOKEN_STORAGE']
    if case=='acp':args=[str(exe),'acp','--gemini-dir',str(g),'--app-data-dir',os.path.relpath(a,g)]
    elif case=='login':args+=['login','--no-browser']
    elif case=='headless':args+=['-p','hello']
    elif case=='logout':args+=['logout']
    elif case not in ('tty','slash'):args+=['usage','--output-format','json']
    s.events=[];s.slot=slot;s.rep=repeat;info=[];out=b''
    try:
        if case=='acp':out=acp(args,e,work,info)
        elif case in ('tty','slash'):out=console(args,e,work,info,case=='slash')
        else:
            r=sp.run(args,input=b'fixture-code\n' if case=='login' else b'',env=e,cwd=work,capture_output=True,timeout=9)
            info.append(r.returncode);out=r.stdout+r.stderr
    except Exception as ex:info.extend([type(ex).__name__,ex.__traceback__.tb_next.tb_lineno if ex.__traceback__.tb_next else 0])
    after=native()
    if case in ('tty','headless','login','slash'):
        clean=re.sub(rb'\x1b\[[0-9;?]*[ -/]*[@-~]',b'',out).lower()
        vocab=set(b"failed error missing load refresh credentials google verification verify email address account access token invalid response authentication unified auth login project required setup client identity id cannot parse user info userinfo scope scopes empty refresh_token id_token no found returned sign signed welcome continue press enter terms model unknown available models server on onboarding select choose trust workspace folder directory terminal config configuration reading settings trajectory request session hello logout code default quota subscription plan unsupported could not fetch get save keyring keychain file generate generation chat conversation stream cloud assist license authentication new create exchange decode jwt malformed claims rejected unable unmarshal permission denied unexpected end input backend api method rpc connect connection refused timeout logged out logging update version feature preview accept policy acknowledge agree use theme dark light start mode next message paste skip send prompt upgrade tip keyboard shortcut intro privacy screen security warning allow yes".split())
        info.append(' '.join(x.decode() for x in re.findall(rb'[a-z_]+',clean) if x in vocab)[:460])

    words=['unknown','flag','unsupported','trust','welcome','login','log out','logout','signed','error','failed','hello','code','authorize','permission','model','remaining_fraction','0.5','sign in','continue','browser','theme','enter','authenticate']
    if case in ('tty','slash'):
        info.append('history' if (a/'history.jsonl').exists() and b'hello' in (a/'history.jsonl').read_bytes() else 'no-history')
    print(json.dumps(dict(case=case,slot=slot,repeat=repeat,wire=sorted(set(s.events)),same=before==after,marker=marker.exists()==(slot=='u'),info=info,words=[w for w in words if w.encode() in out.lower()],size=len(out),file=file.exists(),saved=[i for i in ids if file.exists() and ('fixture-new-'+i).encode() in file.read_bytes()],dialogs=dialogs.copy())))
    dialogs.clear()
dialogs=[]
def monitor():
    while True:
        if sp.run(['pgrep','-x','SecurityAgent'],capture_output=True).returncode==0:dialogs[:]=['agent']
        time.sleep(.2)
def matrix():
    gem.mkdir(exist_ok=True)
    assert not (gem/'antigravity-unified-session').exists()
    if mac:threading.Thread(target=monitor,daemon=True).start()
    with Local(('127.0.0.1',9740),Stub) as s:
        s.events=[];s.swap=False;s.lock=threading.Lock();s.barrier=None
        threading.Thread(target=s.serve_forever,daemon=True).start()
        try:
            for repeat in [1,2]:
                for slot in 'lu':
                    for case in ['control','usage','expired','main','main-expired','acp','headless','login','logout','tty','slash']:
                        probe(case,slot,repeat,s)
        finally:
            s.shutdown()
            (gem/'antigravity-unified-session').unlink(missing_ok=True)
if not (mac or win):sys.exit()
assert os.getenv('GITHUB_ACTIONS')=='true' and os.getenv('RUNNER_ENVIRONMENT')=='github-hosted'
import urllib.request,tarfile
pins=P(__file__).with_name('pins.json')
pin=json.loads(pins.read_text())['mac' if mac else 'win']
payload=root/'payload'
with urllib.request.urlopen(pin['url'],timeout=70) as src,payload.open('wb') as out:shutil.copyfileobj(src,out)
assert hashlib.sha512(payload.read_bytes()).hexdigest()==pin['sha512']
print('verified',pin['version'],pin['sha512'])
if mac:
    with tarfile.open(payload) as tar:
        item=tar.getmember('antigravity')
        assert item.isfile()
        with tar.extractfile(item) as src,exe.open('wb') as out:shutil.copyfileobj(src,out)
    exe.chmod(0o700)
else:shutil.copyfile(shutil.which('curl.exe'),exe)
def reach():
    client='curl' if mac else exe
    return sp.run([client,'--noproxy','*','--connect-timeout','3','-ksI','https://1.1.1.1'],capture_output=True,timeout=7).returncode
assert reach()==0
if mac:
    run('sudo','security','add-trusted-cert','-d','-r','trustRoot','-k','/Library/Keychains/System.keychain',str(cert))
    rules=f'pass quick on lo0 all\nblock return out quick proto {{ tcp udp }} from any to any user {os.getuid()}\n'
    import atexit
    atexit.register(run,'sudo','pfctl','-F','rules')
    run('sudo','pfctl','-f','-',input=rules.encode())
    run('sudo','pfctl','-E')
    assert b'block' in run('sudo','pfctl','-sr')
else:
    run('certutil','-f','-addstore','Root',str(cert))
    print('fixture certificate installed')
    run('netsh','advfirewall','set','allprofiles','state','on')
    run('netsh','advfirewall','firewall','add','rule','name=Fixture','dir=out','action=block','profile=any','program='+str(exe),'enable=yes')
    assert b'Block' in run('netsh','advfirewall','firewall','show','rule','name=Fixture','verbose')
blocked=reach()
print('firewall probe',blocked)
assert blocked in (7,28)
with Local(('127.0.0.1',9740),Stub) as stub:
    stub.events=[];stub.swap=False
    threading.Thread(target=stub.serve_forever,daemon=True).start()
    run('curl' if mac else str(exe),*(() if mac else ('--ssl-no-revoke',)),'-fsS','--proxy','http://127.0.0.1:9740','--cacert',str(cert),'https://fixture.invalid/')
    stub.shutdown()
    print('loopback ok')
print('direct connection succeeded before firewall and failed after')
if win:os.replace(payload,exe)
print('binary',digest(exe.read_bytes()))
env={k:v for k,v in os.environ.items() if k in ['SystemRoot','SYSTEMROOT','WINDIR']}
env.update(HOME=str(root),USERPROFILE=str(root),TEMP=str(root),TMP=str(root),TMPDIR=str(root),PATH=str(root),BROWSER='disabled',AGY_CLI_DISABLE_AUTO_UPDATE='true',ORCA_BACKGROUND_LAUNCH='1',HTTPS_PROXY='http://127.0.0.1:9740',HTTP_PROXY='http://127.0.0.1:9740')
assert pin['version'].encode() in run(exe,'--version',env=env,cwd=root)
with Local(('127.0.0.1',9740),Stub) as stub:
    stub.events=[];stub.swap=False
    threading.Thread(target=stub.serve_forever,daemon=True).start()
    proc=sp.Popen([exe,'usage','--output-format','json'],env=env,cwd=root,stdout=sp.DEVNULL,stderr=sp.DEVNULL)
    try:
        seen=0
        import time
        start=time.monotonic()
        while proc.poll() is None:
            assert time.monotonic()-start<12
            if mac:
                out=sp.run(['lsof','-nP','-a','-p',str(proc.pid),'-i'],capture_output=True)
                assert out.returncode in (0,1)
                lines=out.stdout.splitlines()[1:]
            else:
                lines=[l for l in run('netstat','-ano').splitlines() if l.split() and l.split()[-1]==str(proc.pid).encode()]
            seen+=len(lines)
            assert all(b'127.0.0.1' in l for l in lines)
            time.sleep(.04)
        print('empty launch connections sampled',seen)
    finally:
        if proc.poll() is None:proc.kill();proc.wait()
        stub.shutdown()
print('version verified')
slots={'l':'antigravity','u':'antigravity-unified'}
if mac:
    kc=str(root/'fixture.keychain-db')
    pw=os.urandom(20).hex()
    run('security','create-keychain','-p',pw,kc)
    run('security','unlock-keychain','-p',pw,kc)
    run('security','list-keychains','-d','user','-s',kc)
    run('security','default-keychain','-d','user','-s',kc)
    def read(n):
        r=sp.run(['security','find-generic-password','-s','gemini','-a',n,'-w',kc],capture_output=True,timeout=6)
        if r.returncode==44:return None
        assert r.returncode==0
        return r.stdout.rstrip()
    def write(n,b):
        old=read(n)
        if old==b:return
        if old is not None:run('security','delete-generic-password','-s','gemini','-a',n,kc)
        if b is not None:
            cmd='add-generic-password -A -s gemini -a '+n+' -w '+b.decode()+' "'+kc+'"\n'
            run('security','-i',input=cmd.encode())
else:
    import ctypes as c
    from ctypes import wintypes as w
    api=c.WinDLL('Advapi32',use_last_error=True)
    class Entry(c.Structure):
        _fields_=list(zip('flags type target comment time size data persist count attrs alias user'.split(),[w.DWORD,w.DWORD,w.LPWSTR,w.LPWSTR,w.FILETIME,w.DWORD,c.c_void_p,w.DWORD,w.DWORD,c.c_void_p,w.LPWSTR,w.LPWSTR]))
    def read(n):
        ptr=c.POINTER(Entry)()
        if not api.CredReadW('gemini:'+n,1,0,c.byref(ptr)):
            assert c.get_last_error()==1168
            return None
        try:return c.string_at(ptr.contents.data,ptr.contents.size)
        finally:api.CredFree(ptr)
    def write(n,b):
        if b is None:
            if read(n)!=None:assert api.CredDeleteW('gemini:'+n,1,0)
        else:
            buf=c.create_string_buffer(b)
            entry=Entry(type=1,target='gemini:'+n,user=n,data=c.addressof(buf),size=len(b),persist=2)
            assert api.CredWriteW(c.byref(entry),0)
def stored(a,k):
    if not a:return None
    b=tok(a+k)
    return b'go-keyring-base64:'+base64.b64encode(b) if mac else b
def expected(a):return {'A'+k:digest(stored(a,k)) for k in slots}
def native():return {'A'+k:digest(read(n)) for k,n in slots.items()}
def put(a):
    for k,n in slots.items():write(n,stored(a,k))
    assert native()==expected(a)
assert native()==expected(None)
try:
    put('S')
    if mac:
        for k,n in slots.items():
            assert run('security','find-generic-password','-s','gemini','-a',n,'-w').rstrip()==stored('S',k)
    matrix()
finally:
    put(None)
    if mac:
        run('security','delete-keychain',kc)

print('complete')
