#import <AppKit/AppKit.h>
#import <objc/message.h>
static NSTextView*tv; static NSWindow*w; static FILE*f; static long was=-9; static double t0;
static long state(){ id m=[NSClassFromString(@"NSDictationManager") performSelector:@selector(defaultManager)]; return [[m valueForKey:@"_lastDictationState"] longValue]; }
static double now(){ return [NSDate.date timeIntervalSince1970]; }
static void say(NSString*s){ fprintf(f,"%.1f [%.1f] %s\n",now()-t0,fmod(now(),1000),s.UTF8String); fflush(f); }
static void after(double s,void(^b)(void)){ dispatch_after(dispatch_time(DISPATCH_TIME_NOW,s*1e9),dispatch_get_main_queue(),b); }
@interface A:NSObject<NSApplicationDelegate>@end
@implementation A
-(void)applicationDidFinishLaunching:(id)n{
 w=[[NSWindow alloc] initWithContentRect:NSMakeRect(200,300,600,300) styleMask:15 backing:2 defer:NO]; tv=[[NSTextView alloc] initWithFrame:NSMakeRect(0,0,600,300)]; w.contentView=tv; [w makeKeyAndOrderFront:nil]; [w makeFirstResponder:tv]; [NSApp activateIgnoringOtherApps:YES];
 [NSTimer scheduledTimerWithTimeInterval:.05 repeats:YES block:^(id t){ long s=state(); if(s!=was){ was=s; say([NSString stringWithFormat:@"   state %ld",s]); } }];
 void(^start)(void)=^{ say(@"start"); [NSApp sendAction:NSSelectorFromString(@"startDictation:") to:nil from:NSApp]; };
 NSArray*ways=@[@"stopDictation sender app",@"menu item",@"_stopDictation",@"deactivate+activate",@"discardMarkedText",@"first responder nil+back",@"startDictation again",@"escape event"];
 void(^stop[8])(void)={
  ^{[NSApp sendAction:NSSelectorFromString(@"stopDictation:") to:nil from:NSApp];},
  ^{ id m=[NSClassFromString(@"NSDictationManager") performSelector:@selector(defaultManager)]; [m performSelector:NSSelectorFromString(@"dictationItemSelected:") withObject:nil]; },
  ^{ [NSTextInputContext.currentInputContext performSelector:NSSelectorFromString(@"_stopDictation:") withObject:nil]; },
  ^{ NSTextInputContext*c=NSTextInputContext.currentInputContext; [c deactivate]; [c activate]; },
  ^{ [NSTextInputContext.currentInputContext discardMarkedText]; },
  ^{ [w makeFirstResponder:nil]; [w makeFirstResponder:tv]; },
  ^{ [NSApp sendAction:NSSelectorFromString(@"startDictation:") to:nil from:NSApp]; },
  ^{ for(int k=0;k<2;k++) [NSApp sendEvent:[NSEvent keyEventWithType:k?NSEventTypeKeyUp:NSEventTypeKeyDown location:NSZeroPoint modifierFlags:0 timestamp:NSProcessInfo.processInfo.systemUptime windowNumber:w.windowNumber context:nil characters:@"\e" charactersIgnoringModifiers:@"\e" isARepeat:NO keyCode:53]]; } };
 double t=1; after(t,start); t+=5;
 for(int i=0;i<8;i++){ void(^b)(void)=stop[i]; NSString*name=ways[i]; after(t,^{ if(!state()) say(@"(was not on)"); }); after(t+.1,start); after(t+3.5,^{ say([@"STOP by " stringByAppendingString:name]); @try{b();}@catch(id e){say([e description]);} }); after(t+5.2,^{ say(state()?@"  -> still on":@"  -> off"); }); after(t+5.3,^{ [NSApp hide:nil]; }); after(t+6.0,^{ [NSApp unhide:nil]; [NSApp activateIgnoringOtherApps:YES]; [w makeKeyAndOrderFront:nil]; [w makeFirstResponder:tv]; }); t+=6.8; }
 after(t,^{ say([@"text: " stringByAppendingString:tv.string]); exit(0); });
}
@end
int main(){ @autoreleasepool{ f=fopen("/tmp/tp/app.txt","w"); t0=now(); A*a=[A new]; [NSApplication sharedApplication]; NSApp.delegate=a; [NSApp setActivationPolicy:0]; [NSApp run]; } }
