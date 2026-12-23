#import <AppKit/AppKit.h>
#import <objc/runtime.h>
int main(){ @autoreleasepool{ [NSApplication sharedApplication];
 unsigned n; Class *all=objc_copyClassList(&n);
 for(unsigned i=0;i<n;i++) for(int meta=0;meta<2;meta++){ unsigned m; Class c=meta?object_getClass(all[i]):all[i]; Method *l=class_copyMethodList(c,&m);
  for(unsigned k=0;k<m;k++){ const char*s=sel_getName(method_getName(l[k])); if(strcasestr(s,"dictation")) printf("%c[%s %s] %s\n",meta?'+':'-',class_getName(all[i]),s,method_getTypeEncoding(l[k])); } } } }
