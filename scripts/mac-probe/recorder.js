ObjC.import('AppKit'); ObjC.import('AVFoundation')
function run(){
  const args=ObjC.deepUnwrap($.NSProcessInfo.processInfo.arguments)
  const log=t=>{const s=$(t+'\n');const h=$.NSFileHandle.fileHandleForWritingAtPath('/tmp/tp/log.txt');h.seekToEndOfFile;h.writeData(s.dataUsingEncoding(4));h.closeFile}
  const D=$.NSClassFromString('AVCaptureDevice'),t0=Date.now()
  log('args '+JSON.stringify(args)+' status '+D.authorizationStatusForMediaType('soun'))
  let answer='none'
  try{D.requestAccessForMediaTypeCompletionHandler('soun',ok=>{answer=String(ok)});log('asked')}catch(e){log('block '+e)}
  const app=$.NSProcessInfo.processInfo,step=s=>$.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(s))
  const child=()=>{try{const a=Application.currentApplication();a.includeStandardAdditions=true;return a.doShellScript(`osascript -l JavaScript -e "ObjC.import('AVFoundation');$.NSClassFromString('AVCaptureDevice').authorizationStatusForMediaType('soun')"`.replace(/\$/g,'\\$'))}catch(e){return 'child '+e}}
  for(let i=0;i<11;i++){step(1);log((Date.now()-t0)+' answer '+answer+' in process '+D.authorizationStatusForMediaType('soun')+' child '+child())}
  log('done')
}
