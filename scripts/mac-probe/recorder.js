ObjC.import('AppKit'); ObjC.import('AVFoundation')
function run(){
  const log=t=>{const s=$(t+'\n');const h=$.NSFileHandle.fileHandleForWritingAtPath('/tmp/tp/log.txt');h.seekToEndOfFile;h.writeData(s.dataUsingEncoding(4));h.closeFile}
  try{
    log('running')
    $.NSApplication.sharedApplication.setActivationPolicy(1)
    log('status '+$.AVCaptureDevice.authorizationStatusForMediaType($.AVMediaTypeAudio))
    const settings=$({AVFormatIDKey:1819304813,AVSampleRateKey:16000,AVNumberOfChannelsKey:1,AVLinearPCMBitDepthKey:16,AVLinearPCMIsFloatKey:false,AVLinearPCMIsBigEndianKey:false})
    const err=Ref()
    const rec=$.AVAudioRecorder.alloc.initWithURLSettingsError($.NSURL.fileURLWithPath('/tmp/tp/sound.wav'),settings,err)
    log('recorder '+(rec.isNil&&rec.isNil())+' '+(err[0]?ObjC.unwrap(err[0].localizedDescription):''))
    log('record '+rec.record)
    const t0=Date.now();let last=-1
    while(Date.now()-t0<8000){
      $.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(.05))
      const size=ObjC.unwrap($.NSFileManager.defaultManager.attributesOfItemAtPathError('/tmp/tp/sound.wav',null).fileSize)
      if(size!==last){log((Date.now()-t0)+' ms '+size);last=size}
    }
    log('time '+rec.currentTime+' status '+$.AVCaptureDevice.authorizationStatusForMediaType($.AVMediaTypeAudio))
    rec.stop;log('done')
  }catch(e){log('ERROR '+e)}
}
