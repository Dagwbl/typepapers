ObjC.import('AppKit'); ObjC.import('AVFoundation')
function run(){
  const log=t=>{const s=$(t+'\n');const h=$.NSFileHandle.fileHandleForWritingAtPath('/tmp/tp/log.txt');h.seekToEndOfFile;h.writeData(s.dataUsingEncoding(4));h.closeFile}
  try{
    log('running')
    $.NSApplication.sharedApplication.setActivationPolicy(1)
    for(const [n,f] of [['a',()=>$.NSClassFromString('AVCaptureDevice')],['b',()=>$.AVAudioApplication],['c',()=>$.AVAudioRecorder],['d',()=>$.AVAudioEngine],['e',()=>{ObjC.bindFunction('objc_getClass',['id',['char *']]);return $.objc_getClass('AVCaptureDevice')}]])try{const c=f();log(n+' '+typeof c+' '+(c&&c.isNil?c.isNil():''))}catch(e){log(n+' '+e)}
    const D=$.NSClassFromString('AVCaptureDevice')
    const status=()=>{try{return D.authorizationStatusForMediaType('soun')}catch(e){return String(e)}}
    log('status '+status())
    const settings=$({AVFormatIDKey:1819304813,AVSampleRateKey:16000,AVNumberOfChannelsKey:1,AVLinearPCMBitDepthKey:16,AVLinearPCMIsFloatKey:false,AVLinearPCMIsBigEndianKey:false})
    const err=Ref()
    const rec=$.AVAudioRecorder.alloc.initWithURLSettingsError($.NSURL.fileURLWithPath('/tmp/tp/sound.wav'),settings,err)
    log('recorder '+(rec.isNil&&rec.isNil())+' '+(err[0]?ObjC.unwrap(err[0].localizedDescription):''))
    log('record '+rec.record)
    const t0=Date.now();let last=-1
    while(Date.now()-t0<9000){
      $.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(.05))
      const size=ObjC.unwrap($.NSFileManager.defaultManager.attributesOfItemAtPathError('/tmp/tp/sound.wav',null).fileSize)
      if(size!==last){log((Date.now()-t0)+' ms '+size);last=size}
    }
    log('time '+rec.currentTime+' status '+status())
    rec.stop;log('done')
  }catch(e){log('ERROR '+e)}
}
