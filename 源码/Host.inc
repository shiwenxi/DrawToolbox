#if !__has_include(<Cocoa/Cocoa.h>)
@interface NSRunningApplication(Multi)
@property(readonly) NSURL *bundleURL;
@end
@interface NSWorkspace(Multi)
@property(readonly) NSArray *runningApplications;
- (NSURL*)URLForApplicationWithBundleIdentifier:(NSString*)s;
@end
@interface NSBundle(Multi)
+ (instancetype)bundleWithURL:(NSURL*)url;
- (id)objectForInfoDictionaryKey:(NSString*)s;
@end
@interface NSAppleEventDescriptor:NSObject
@property(readonly) NSString*stringValue;
@end
@interface NSAppleScript:NSObject
- (instancetype)initWithSource:(NSString*)s;
- (NSAppleEventDescriptor*)executeAndReturnError:(NSDictionary**)err;
@end
@interface NSProcessInfo:NSObject
+ (instancetype)processInfo;
@property(readonly) NSString*globallyUniqueString;
@end
extern NSString *NSTemporaryDirectory(void);
@interface NSFileManager(Multi)
- (BOOL)removeItemAtPath:(NSString*)file error:(NSError**)err;
@end
#endif
static NSString *cdrID,*cdrYear;
static NSString *yearOf(NSString*bid){
 if(![bid hasPrefix:@"com.corel.coreldrawsuite."]||![bid hasSuffix:@".coreldraw"])return nil;
 NSArray*parts=[bid componentsSeparatedByString:@"."];
 if(parts.count!=5)return nil;
 NSString*y=parts[3];return y.length==4&&[y hasPrefix:@"20"]&&strspn(y.UTF8String,"0123456789")==4?y:nil;
}
static int designHost(NSRunningApplication*a){
 NSString*bid=a.bundleIdentifier;
 return yearOf(bid)?1:[bid isEqualToString:@"com.adobe.illustrator"]?2:[bid isEqualToString:@"com.adobe.Photoshop"]?3:0;
}
static NSString*versionOf(NSRunningApplication*a){
 return [[NSBundle bundleWithURL:a.bundleURL] objectForInfoDictionaryKey:@"CFBundleShortVersionString"]?:@"";
}
static void changeCDR(NSString*y){
 cdrYear=y;cdrID=F(@"com.corel.coreldrawsuite.%@.coreldraw",y);
}
static void detectCDR(void){
 NSWorkspace*w=[NSWorkspace sharedWorkspace];NSString*y=yearOf(w.frontmostApplication.bundleIdentifier);
 NSArray*apps=w.runningApplications;
 for(int i=0;!y&&i<apps.count;i++)y=yearOf([apps[i] bundleIdentifier]);
 if(!y)y=[PREF stringForKey:@"lastCDR"];
 if(!y||!yearOf(F(@"com.corel.coreldrawsuite.%@.coreldraw",y))||![w URLForApplicationWithBundleIdentifier:F(@"com.corel.coreldrawsuite.%@.coreldraw",y)]){
  y=nil;for(int i=2035;i>=2019&&!y;i--)if([w URLForApplicationWithBundleIdentifier:F(@"com.corel.coreldrawsuite.%d.coreldraw",i)])y=F(@"%d",i);
 }
 changeCDR(y?:@"2025");
}
static NSString*drawPath(NSString*s){
 return [F(@"~/Library/Application Support/Corel/CorelDRAW Graphics Suite %@/Draw/%@",cdrYear,s) stringByExpandingTildeInPath];
}
static NSString *root(void){return drawPath(@"Scripts");}
static NSData *workspaceData(void){return [NSData dataWithContentsOfFile:drawPath(@"Workspace/_default.cdws")];}
static NSString*escaped(NSString*s){
 return [[s stringByReplacingOccurrencesOfString:@"\\" withString:@"\\\\"]stringByReplacingOccurrencesOfString:@"\"" withString:@"\\\""];
}
static NSString*adobeRun(NSRunningApplication*target,NSString*cmd,NSString*file){
 int kind=designHost(target);
 if(kind<2||!target.bundleURL.path.length||!cmd.length||cmd.length>700||strspn(cmd.UTF8String,"abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:.")!=cmd.length)return @"ERR:目标或参数无效";
 NSString*src=[NSString stringWithContentsOfFile:[[NSBundle mainBundle]pathForResource:([cmd hasPrefix:@"CDRBOX1:board:"]?@"BoardAdobe":@"Adobe") ofType:@"js"] encoding:4 error:NULL];
 if(!src)return @"ERR:缺少 Adobe 脚本";
 src=[[[src stringByReplacingOccurrencesOfString:@"__REQUEST__" withString:cmd]stringByReplacingOccurrencesOfString:@"__KIND__" withString:kind==2?@"AI":@"PS"]stringByReplacingOccurrencesOfString:@"__PHOTO__" withString:[file stringByReplacingOccurrencesOfString:@"'" withString:@"\\'"]];
 if(kind==2&&[cmd hasPrefix:@"CDRBOX1:audit:"]&&[cmd containsString:@":scan:"]){
  // Illustrator's do javascript event. Send it on the scan queue without AppleScript on the UI thread.
  NSAppleEventDescriptor*address=[NSAppleEventDescriptor descriptorWithProcessIdentifier:target.processIdentifier];
  NSAppleEventDescriptor*event=[NSAppleEventDescriptor appleEventWithEventClass:'misc' eventID:'DjxM' targetDescriptor:address returnID:kAutoGenerateReturnID transactionID:kAnyTransactionID];
  [event setParamDescriptor:[NSAppleEventDescriptor descriptorWithString:src] forKeyword:keyDirectObject];
  NSError*error=nil;
  NSAppleEventDescriptor*reply=[event sendEventWithOptions:NSAppleEventSendWaitForReply timeout:90 error:&error];
  NSString*text=[reply paramDescriptorForKeyword:keyDirectObject].stringValue;
  return text?:F(@"ERR:%@",[reply paramDescriptorForKeyword:keyErrorString].stringValue?:error.localizedDescription?:@"未收到 AI 统计结果");
 }
 NSString*program=F(@"with timeout of 90 seconds\ntell application \"%@\" to do javascript \"%@\"\nend timeout",[escaped(target.bundleURL.path) description],escaped(src));
 NSDictionary*err=nil;
 NSAppleScript*script=[[NSAppleScript alloc]initWithSource:program];
 NSString*reply=[script executeAndReturnError:&err].stringValue;
 if(!reply)return F(@"ERR:%@",err[@"NSAppleScriptErrorMessage"]?:@"请检查系统设置 → 自动化权限");
 return reply;
}
