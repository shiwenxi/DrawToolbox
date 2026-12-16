static BOOL same(NSString*a,NSString*b){return [a isEqualToString:b];}
// Persist the same modifier bits and key names used by Setup.pl.
typedef struct { unsigned short code; const char*name; } KeyMap;
static const KeyMap keysMac[]={
 {0,"a"},{11,"b"},{8,"c"},{2,"d"},{14,"e"},{3,"f"},{5,"g"},{4,"h"},{34,"i"},{38,"j"},{40,"k"},{37,"l"},{46,"m"},{45,"n"},{31,"o"},{35,"p"},{12,"q"},{15,"r"},{1,"s"},{17,"t"},{32,"u"},{9,"v"},{13,"w"},{7,"x"},{16,"y"},{6,"z"},
 {29,"0"},{18,"1"},{19,"2"},{20,"3"},{21,"4"},{23,"5"},{22,"6"},{26,"7"},{28,"8"},{25,"9"},
 {43,","},{47,"."},{24,"="},{33,"["},{30,"]"},{42,"\\"},{44,"/"},{27,"-"},
 {122,"VK_F1"},{120,"VK_F2"},{99,"VK_F3"},{118,"VK_F4"},{96,"VK_F5"},{97,"VK_F6"},{98,"VK_F7"},{100,"VK_F8"},{101,"VK_F9"},{109,"VK_F10"},{103,"VK_F11"},{111,"VK_F12"},{105,"VK_F13"},{107,"VK_F14"},{113,"VK_F15"},{106,"VK_F16"},{64,"VK_F17"},{79,"VK_F18"},{80,"VK_F19"},{90,"VK_F20"}
};
static const unsigned modFlags[]={1<<20,1<<17,1<<19,1<<18};
static const unsigned modKeys[]={55,56,58,59};
static BOOL parseKey(NSString*spec,int*mask,int*code){
 NSArray*parts=[spec componentsSeparatedByString:@":"];
 if(parts.count!=2)return NO;
 int m=(int)[parts[0] integerValue];
 if(m<0||m>15||!same(parts[0],F(@"%d",m)))return NO;
 for(unsigned i=0;i<sizeof(keysMac)/sizeof(*keysMac);i++){
   if(!strcmp([parts[1] UTF8String],keysMac[i].name)&&((m&13)||[parts[1] hasPrefix:@"VK_F"])){
     if(mask)*mask=m;if(code)*code=keysMac[i].code;return YES;
   }
 }
 return NO;
}
static NSString*fromKey(unsigned code,NSUInteger flags){
 int m=0;for(int j=0;j<4;j++)if(flags&modFlags[j])m|=1<<j;
 for(unsigned i=0;i<sizeof(keysMac)/sizeof(*keysMac);i++)if(keysMac[i].code==code){
   NSString*s=F(@"%d:%s",m,keysMac[i].name);
   return parseKey(s,NULL,NULL)?s:nil;
 }
 return nil;
}
static NSString*keyName(NSString*spec){
 int m;if(!parseKey(spec,&m,NULL))return @"";
 NSString*k=[spec componentsSeparatedByString:@":"][1];
 return F(@"%@%@%@%@%@",m&8?@"⌃":@"",m&4?@"⌥":@"",m&1?@"⌘":@"",m&2?@"⇧":@"",[k hasPrefix:@"VK_"]?[k substringFromIndex:3]:k.uppercaseString);
}
static NSString*savedKey(void){
 NSString*s=[PREF stringForKey:@"shortcutSpec"];
 return parseKey(s,NULL,NULL)?s:@"3:9";
}
static NSString*choice(void){return same([PREF stringForKey:@"trigger"],@"手动")?@"手动":keyName(savedKey());}
static BOOL sendShortcut(int pid,NSString*spec){
 int m,code;if(!parseKey(spec,&m,&code))return NO;
 unsigned keys[5]={0},masks[5]={0};int n=0;
 for(int j=0;j<4;j++)if(m&(1<<j)){keys[n]=modKeys[j];masks[n++]=modFlags[j];}
 keys[n++]=code;
 CGEventRef events[10]={0};unsigned flags=0;
 for(int i=0;i<2*n;i++){
   BOOL down=i<n;int j=down?i:2*n-1-i;
   if(down)flags|=masks[j];else flags&=~masks[j];
   events[i]=CGEventCreateKeyboardEvent(NULL,keys[j],down);
   if(!events[i]){while(i)CFRelease(events[--i]);return NO;}
   CGEventSetFlags(events[i],flags);
 }
 BOOL ready=pid==0||[NSWorkspace sharedWorkspace].frontmostApplication.processIdentifier==pid;
 for(int i=0;i<2*n;i++){
   if(ready&&pid>0)CGEventPostToPid(pid,events[i]);
   CFRelease(events[i]);
 }
 return ready;
}
static BOOL shortcut(int pid){return sendShortcut(pid,savedKey());}
