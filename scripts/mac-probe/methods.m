#import <AppKit/AppKit.h>
#import <objc/runtime.h>
static void dump(Class c,const char*only){ unsigned n; printf("== %s : %s\n",class_getName(c),class_getName(class_getSuperclass(c)));
 Ivar*v=class_copyIvarList(c,&n); if(!only) for(unsigned i=0;i<n;i++) printf("ivar %s %s\n",ivar_getName(v[i]),ivar_getTypeEncoding(v[i]));
 for(int m=0;m<2;m++){ Method*l=class_copyMethodList(m?object_getClass(c):c,&n); for(unsigned i=0;i<n;i++){ const char*s=sel_getName(method_getName(l[i])); if(!only||strcasestr(s,only)) printf("%c %s %s\n",m?'+':'-',s,method_getTypeEncoding(l[i])); } } }
int main(){ @autoreleasepool{ [NSApplication sharedApplication]; dump(NSClassFromString(@"NSDictationManager"),NULL); dump([NSApplication class],"ictation"); dump([NSTextInputContext class],"ictation"); } }
