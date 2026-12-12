"""Native WGL framebuffer used by the two signed-distance-field film studies."""
import ctypes as c
import struct
from pathlib import Path

W,H=1920,1080

def context():
    gl,user,gdi=c.windll.opengl32,c.windll.user32,c.windll.gdi32
    p,i,u,s=c.c_void_p,c.c_int,c.c_uint,c.c_char_p
    def api(dll,name,result,*args):
        if dll:
            func=getattr(dll,name)
            func.restype=result
            func.argtypes=args
            return func
        ptr=proc(name.encode())
        if not ptr: raise RuntimeError(name)
        return c.WINFUNCTYPE(result,*args)(ptr)
    # Unshown WS_POPUP, single-buffered. No desktop capture.
    window = api(user,'CreateWindowExW',p,u,c.c_wchar_p,c.c_wchar_p,u,i,i,i,i,p,p,p,p)(
        0,'STATIC','',0x80000000,0,0,W,H,None,None,None,None)
    dc=api(user,'GetDC',p,p)(window)
    desc=struct.pack('<HHIBB30x',40,1,0x24,0,24)
    fmt=api(gdi,'ChoosePixelFormat',i,p,s)(dc,desc)
    if not fmt or not api(gdi,'SetPixelFormat',i,p,i,s)(dc,fmt,desc): raise RuntimeError('WGL pixel format')
    rc=api(gl,'wglCreateContext',p,p)(dc)
    if not rc or not api(gl,'wglMakeCurrent',i,p,p)(dc,rc): raise RuntimeError('WGL context')
    name=api(gl,'glGetString',s,u)
    print('GL',name(0x1F01),name(0x1F02),flush=True)
    proc=api(gl,'wglGetProcAddress',p,s)
    def shader(kind,src):
        handle=api(None,'glCreateShader',u,u)(kind)
        api(None,'glShaderSource',None,u,i,p,p)(handle,1,c.byref(s(src)),None)
        api(None,'glCompileShader',None,u)(handle)
        log=c.create_string_buffer(4096)
        api(None,'glGetShaderInfoLog',None,u,i,p,p)(handle,4096,None,log)
        if log.value: print(log.value.decode(),flush=True)
        status=i()
        api(None,'glGetShaderiv',None,u,u,p)(handle,0x8B81,c.byref(status))
        if not status.value: raise RuntimeError('GLSL compile')
        return handle
    vertex=shader(0x8B31,b'#version 330\nvoid main(){gl_Position=vec4(gl_VertexID==1?3.:-1., gl_VertexID==2?3.:-1.,0.,1.);}')
    fragment=shader(0x8B30,Path(__file__).with_suffix('.frag').read_bytes())
    program=api(None,'glCreateProgram',u)()
    for v in [vertex,fragment]: api(None,'glAttachShader',None,u,u)(program,v)
    api(None,'glLinkProgram',None,u)(program)
    api(None,'glUseProgram',None,u)(program)
    # Render into a texture even if the desktop is smaller than the shot.
    bind=u()
    api(None,'glGenFramebuffers',None,i,p)(1,c.byref(bind))
    api(None,'glBindFramebuffer',None,u,u)(0x8D40,bind)
    texture=u()
    api(gl,'glGenTextures',None,i,p)(1,c.byref(texture))
    api(gl,'glBindTexture',None,u,u)(0x0DE1,texture)
    api(gl,'glTexImage2D',None,u,i,i,i,i,i,u,u,p)(0x0DE1,0,0x8058,W,H,0,0x1908,0x1401,None)
    api(None,'glFramebufferTexture2D',None,u,u,u,u,i)(0x8D40,0x8CE0,0x0DE1,texture,0)
    assert api(None,'glCheckFramebufferStatus',u,u)(0x8D40)==0x8CD5
    api(gl,'glViewport',None,i,i,i,i)(0,0,W,H)
    uniform=api(None,'glGetUniformLocation',i,u,s)(program,b'params')
    assert uniform>=0
    set_params=api(None,'glUniform2f',None,i,c.c_float,c.c_float)
    draw=api(gl,'glDrawArrays',None,u,i,i)
    read=api(gl,'glReadPixels',None,i,i,i,i,u,u,p)
    pixels=c.create_string_buffer(W*H*3)
    def render(frame,noir):
        set_params(uniform,frame/30.,float(noir))
        draw(4,0,3)
        read(0,0,W,H,0x1907,0x1401,pixels)
        return pixels.raw
    return render

if __name__=='__main__':
    context()(0,False)
