// The helper app "Type Papers" for the Mac (JavaScript for Automation). macOS compiles it on the reader's own Mac,
// see mac-microphone.js. It records into the folder named by its last argument while the file "alive" there is
// renewed, and then removes the folder. Its file "state" says: asking, denied, missing, on or gone.
ObjC.import('AppKit');
ObjC.import('AVFoundation');

function run() {
  const files = $.NSFileManager.defaultManager, folder = ObjC.deepUnwrap($.NSProcessInfo.processInfo.arguments).pop();
  const file = name => folder + '/' + name;
  if (!files.fileExistsAtPath(file('alive'))) return;
  $.NSApplication.sharedApplication.setActivationPolicy(1);  // no icon in the Dock
  let state = '';
  const say = text => {
    if (text !== state) $(state = text).writeToFileAtomicallyEncodingError(file('state'), true, 4, null);
  };
  const wait = seconds => $.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(seconds));
  const wanted = () => {
    const about = files.attributesOfItemAtPathError(file('alive'), null);
    return !about.isNil() && -about.objectForKey('NSFileModificationDate').timeIntervalSinceNow < 10;
  };
  const devices = $.NSClassFromString('AVCaptureDevice'), SOUND = 'soun';
  // 0 not asked yet, 3 yes, else no. Whole numbers from macOS arrive here as text.
  const allowed = () => Number(devices.authorizationStatusForMediaType(SOUND));

  if (!allowed()) {
    say('asking');
    devices.requestAccessForMediaTypeCompletionHandler(SOUND, () => {});
    while (!allowed() && wanted()) wait(.1);
  }
  let recorder;
  if (wanted()) {
    if (allowed() !== 3) say('denied');
    else if (devices.defaultDeviceWithMediaType(SOUND).isNil()) say('missing');
    else {
      recorder = $.AVAudioRecorder.alloc.initWithURLSettingsError($.NSURL.fileURLWithPath(file('sound.wav')), $({
        AVFormatIDKey: 0x6C70636D, AVSampleRateKey: 24000, AVNumberOfChannelsKey: 1,  // "lpcm"
        AVLinearPCMBitDepthKey: 16, AVLinearPCMIsFloatKey: false, AVLinearPCMIsBigEndianKey: false
      }), null);
      say(recorder.record ? 'on' : 'missing');
      while (state === 'on' && wanted()) {
        wait(.2);
        if (!recorder.recording) say('gone');
      }
      recorder.stop;
      files.removeItemAtPathError(file('sound.wav'), null);
    }
  }
  // Time to read the last state, unless nobody is there any more.
  for (let i = 0; i < 20 && wanted(); i++) wait(.1);
  files.removeItemAtPathError(folder, null);
}
