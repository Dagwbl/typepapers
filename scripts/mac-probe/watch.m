#import <AppKit/AppKit.h>
int main(int c,char**v){ setbuf(stdout,NULL); NSString*last=@""; for(int i=0;i<900;i++){ @autoreleasepool{
 NSArray*w=CFBridgingRelease(CGWindowListCopyWindowInfo(kCGWindowListOptionOnScreenOnly,0)); NSMutableArray*o=[NSMutableArray new];
 for(NSDictionary*x in w){ NSString*n=x[@"kCGWindowOwnerName"]; if([n rangeOfString:@"Dictation" options:1].length||[n rangeOfString:@"CursorUI" options:1].length||[n rangeOfString:@"TextInput" options:1].length){ NSDictionary*b=x[@"kCGWindowBounds"]; [o addObject:[NSString stringWithFormat:@"%@ %@x%@",n,b[@"Width"],b[@"Height"]]]; } }
 NSString*s=[o componentsJoinedByString:@", "]; if(![s isEqual:last]){ printf("%.1f windows: %s\n",fmod([[NSDate date] timeIntervalSince1970],1000),s.UTF8String); last=s; } usleep(200000);} } }
