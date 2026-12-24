// Select local ICC profiles only; never send display RGB back as ink values.
static NSArray *profileFiles(void){
 return @[@"JapanColor2001Coated.icc",@"JapanColor2001Uncoated.icc",@"JapanColor2003WebCoated.icc",@"JapanWebCoated.icc",@"USWebCoatedSWOP.icc",@"ISOcoated_v2_eci.icc",@"ISOcoated_v2_300_eci.icc",@"CoatedFOGRA39.icc",@"CoatedFOGRA27.icc",@"CoatedGRACoL2006.icc",@"ISOuncoated.icc"];
}
static NSColorSpace *loadPress(NSString*file){
 if(same(file,@"generic"))return [NSColorSpace genericCMYKColorSpace];
 if(![profileFiles() containsObject:file])return nil;
 NSString*path=[F(@"/Library/Corel/CorelDRAW Graphics Suite %@/CommonData/Color",cdrYear?:@"2025") stringByAppendingPathComponent:file];
 NSData*data=[NSData dataWithContentsOfFile:path];
 if(!data.length)return nil;
 NSColorSpace*s=[[NSColorSpace alloc]initWithICCProfileData:data];
 return s.numberOfColorComponents==4?s:nil;
}
static NSColor* proofColor(NSColorSpace*space,Ink4 ink){
 CGFloat v[]={ink.c/100.,ink.m/100.,ink.y/100.,ink.k/100.,1.};
 return [NSColor colorWithColorSpace:space components:v count:5];
}
static NSString* proofHex(NSColorSpace*space,Ink4 ink){
 return Hex(proofColor(space,ink))?:Hex(proofColor([NSColorSpace genericCMYKColorSpace],ink));
}
static BOOL readInk(NSString*text,Ink4*out){
 if(!text||text.length>80)return NO;
 NSString*s=[text uppercaseString];
 s=[s stringByReplacingOccurrencesOfString:@"，" withString:@","];
 s=[s stringByReplacingOccurrencesOfString:@"％" withString:@"%"];
 const char*ptr=s.UTF8String;int values[4]={0};if(!ptr)return NO;
 for(int i=0;i<4;i++){
   ptr+=strspn(ptr," \t\r\n");
   if(*ptr=="CMYK"[i])ptr++;
   ptr+=strspn(ptr," \t");
   size_t n=strspn(ptr,"0123456789");if(n<1||n>3)return NO;
   for(int j=0;j<n;j++)values[i]=10*values[i]+*ptr++-'0';
   if(values[i]>100)return NO;
   if(*ptr=='%')ptr++;
   size_t blanks=strspn(ptr," \t\r\n");ptr+=blanks;
   if(i<3){
     if(*ptr=='/'||*ptr==',')ptr++;
     else if(!blanks&&*ptr!="CMYK"[i+1])return NO;
   }
 }
 if(*ptr)return NO;
 *out=(Ink4){values[0],values[1],values[2],values[3]};return YES;
}
static BOOL sampledInk(NSColor*color,NSColorSpace*space,Ink4*out){
 NSColor*v=[color colorUsingColorSpace:space];if(!v||space.numberOfColorComponents!=4)return NO;
 CGFloat comps[5]={0};[v getComponents:comps];
 int p[4];for(int i=0;i<4;i++){if(!isfinite(comps[i]))return NO;p[i]=(int)round(cap(comps[i],0,1)*100);}
 *out=(Ink4){p[0],p[1],p[2],p[3]};return YES;
}
static Ink4 storedPlate(NSString*key,NSString*previous){
 Ink4 value;if(readInk([PREF stringForKey:key],&value))return value;
 return localInk(previous);
}
