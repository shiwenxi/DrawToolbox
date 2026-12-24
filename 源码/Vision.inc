// Only accept exact 13 digit values which pass the EAN check digit.
static NSString*eanClean(NSString*s){
 if(!s||s.length>1024)return nil;
 char digits[14];int n=0;
 for(int i=0;i<s.length;i++){
   int c=[s characterAtIndex:i];
   if(c>=65296&&c<=65305)c-=65248;
   if(c==0||c==45||c==160||c==8201||c==8239||c<=32)continue;
   if(c<48||c>57||n==13)return nil;
   digits[n++]=c;
 }
 digits[n]=0;return n?[NSString stringWithUTF8String:digits]:nil;
}
static void acceptNumber(NSMutableArray*found,NSString*s){
 if(s.length==13&&same(eanCode(s),s)&&![found containsObject:s])[found addObject:s];
}
static NSString*scanImage(NSData*data){
 if(!data.length)return nil;
 NSMutableArray*found=[NSMutableArray array];
 VNImageRequestHandler*h=[[VNImageRequestHandler alloc]initWithData:data options:[NSDictionary new]];
 VNDetectBarcodesRequest*b=[VNDetectBarcodesRequest new];[b setUsesCPUOnly:YES];
 if([h performRequests:@[b] error:NULL]){
   NSArray*hits=[b results];
   for(int i=0;i<hits.count;i++){
     VNBarcodeObservation*hit=hits[i];acceptNumber(found,eanClean([hit payloadStringValue]));
   }
 }
 if(found.count)return found.count==1?found[0]:@"MULTI";
 VNRecognizeTextRequest*req=[VNRecognizeTextRequest new];[req setRecognitionLevel:1];
 [req setUsesLanguageCorrection:NO];[req setRecognitionLanguages:@[@"en-US"]];
 if(![h performRequests:@[req] error:NULL])return nil;
 NSArray*rows=[req results];NSMutableArray*parts=[NSMutableArray array];double xs[100],ys[100],hs[100];
 for(int i=0;i<rows.count&&parts.count<100;i++){
   VNRecognizedTextObservation*row=rows[i];NSArray*options=[row topCandidates:1];if(!options.count)continue;
   VNRecognizedText*option=options[0];NSString*s=eanClean([option string]);if(!s)continue;
   acceptNumber(found,s);
   if(s.length>=13)continue;
   int n=(int)parts.count;[parts addObject:s];
   xs[n]=[row boundingBox].origin.x;hs[n]=[row boundingBox].size.height;
   ys[n]=[row boundingBox].origin.y+.5*hs[n];
 }
 // OCR often splits the first digit from the two groups of six.
 for(int i=0;i<parts.count;i++){
   NSString*s=parts[i];int at=i;
   while(s.length<13){
     int next=-1;
     for(int j=0;j<parts.count;j++)if(xs[j]>xs[at]&&fabs(ys[i]-ys[j])<.6*fmax(hs[i],hs[j])&&(next<0||xs[j]<xs[next]))next=j;
     if(next<0)break;
     s=F(@"%@%@",s,parts[next]);at=next;
   }
   acceptNumber(found,s);
 }
 return found.count>1?@"MULTI":found.count?found[0]:nil;
}
static NSData*flattenEAN(NSData*data){
 if(!data.length||data.length>64000000)return nil;
   NSImage*image=[[NSImage alloc]initWithData:data];NSSize size=[image size];
   if(!(size.width>0&&size.height>0))return nil;
   double ratio=800/fmax(size.width,size.height);
   double w=round(size.width*ratio),h=round(size.height*ratio);
   NSImage*flat=[[NSImage alloc]initWithSize:(NSSize){w+120,h+120}];
   [flat lockFocus];[C(@"FFFFFF")setFill];
   [[NSBezierPath bezierPathWithRoundedRect:RECT(0,0,w+120,h+120) xRadius:0 yRadius:0]fill];
   [image drawInRect:RECT(60,60,w,h)];[flat unlockFocus];
   return [flat TIFFRepresentation];
}
static NSData*eanImage(NSPasteboard*p){
 NSArray*types=@[@"public.png",@"public.tiff",@"com.adobe.pdf",@"public.jpeg"];
 for(int i=0;i<types.count;i++){
   NSData*data=[p dataForType:types[i]];if(!data.length||data.length>64000000)continue;
   NSData*flat=flattenEAN(data);if(flat)return flat;
 }
 return nil;
}
static NSString*fontQuery(NSString*s){
 return [[s.uppercaseString stringByReplacingOccurrencesOfString:@" " withString:@""]stringByReplacingOccurrencesOfString:@"-" withString:@""];
}
