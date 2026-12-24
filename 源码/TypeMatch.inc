#import <CoreText/CoreText.h>
// The normalized ink mask is only an approximate visual distance, not a probability.
typedef struct {float cells[160*40];float aspect;float chars[16*24*24];int n;} GlyphMask;
static BOOL makeMask(unsigned char*pix,int w,int h,int pieces,GlyphMask*out){
 int bins[256]={0},border[256]={0};double total=0;
 for(int y=0;y<h;y++)for(int x=0;x<w;x++){
  int v=pix[y*w+x];bins[v]++;total+=v;if(!x||!y||x==w-1||y==h-1)border[v]++;
 }
 int threshold=0,lo=0;double best=0,sum=0;
 for(int i=0;i<255;i++){lo+=bins[i];sum+=bins[i]*i;int hi=w*h-lo;if(!lo||!hi)continue;
  double delta=sum/lo-(total-sum)/hi,score=(double)lo*hi*delta*delta;
  if(score>best){best=score;threshold=i;}
 }
 if(!best)return NO;
 int dark=0;for(int i=0;i<=threshold;i++)dark+=border[i];
 BOOL invert=dark>w+h-2;
 int l=w,t=h,r=-1,b=-1;
 for(int y=0;y<h;y++)for(int x=0;x<w;x++)if((pix[y*w+x]<=threshold)!=invert){
   l=MIN(x,l);r=MAX(x,r);t=MIN(y,t);b=MAX(y,b);
 }
 if(r<=l||b<=t)return NO;
 out->n=0;
 // Chinese glyphs have approximately equal advances. Align each ink box separately.
 if(pieces>=2&&pieces<=16&&r-l>=pieces*5){
  int start=l;
  for(int k=0;k<pieces;k++){
   int end=r+1;
   if(k+1<pieces){
    double pitch=(r-l+1.)/pieces,center=l+(k+1)*pitch,score=1e9;
    for(int x=MAX(start+1,(int)(center-.21*pitch));x<=MIN(r,(int)(center+.21*pitch));x++){
     double cost=fabs(x-center)/pitch;
     for(int y=t;y<=b;y++)cost+=((pix[y*w+x]<=threshold)!=invert);
     if(cost<score){score=cost;end=x;}
    }
   }
   int x0=end,x1=start-1,y0=b,y1=t;
   for(int y=t;y<=b;y++)for(int x=start;x<end;x++)if((pix[y*w+x]<=threshold)!=invert){
    x0=MIN(x0,x);x1=MAX(x1,x);y0=MIN(y0,y);y1=MAX(y1,y);
   }
   if(x1<x0)break;
   for(int j=0;j<24;j++)for(int i=0;i<24;i++){
    int cnt=0;
    for(int v=0;v<3;v++)for(int u=0;u<3;u++)
      cnt+=((pix[(y0+(6*j+2*v+1)*(y1-y0+1)/144)*w+x0+(6*i+2*u+1)*(x1-x0+1)/144]<=threshold)!=invert);
    out->chars[k*576+j*24+i]=cnt/9.f;
   }
   out->n++;start=end;
  }
 }
 out->aspect=(float)(r-l+1)/(b-t+1);
 for(int j=0;j<40;j++)for(int i=0;i<160;i++){
  int count=0;
  for(int m=0;m<3;m++)for(int n=0;n<3;n++){
   int y=t+(6*j+2*m+1)*(b-t+1)/240,x=l+(6*i+2*n+1)*(r-l+1)/960;
   count+=(pix[y*w+x]<=threshold)!=invert;
  }out->cells[j*160+i]=count/9.f;
 }
 return YES;
}
static double maskDistance(GlyphMask*a,GlyphMask*b){
 double diff=0,size=0;for(int i=0;i<6400;i++){float v=a->cells[i],u=b->cells[i];diff+=(u-v)*(u-v);size+=u*u+v*v;}
 double whole=diff/(size+.001);
 if(a->n&&a->n==b->n){
  // Align each character within one grid cell. Downweight a single
  // embellished character without allowing it to decide the whole match.
  double sum=0,worst=0;
  for(int k=0;k<a->n;k++){
   float*x=a->chars+k*576,*y=b->chars+k*576;
   double energy=.001;for(int i=0;i<576;i++)energy+=x[i]*x[i]+y[i]*y[i];
   double best=1;
   for(int dy=-1;dy<=1;dy++)for(int dx=-1;dx<=1;dx++){
    double dot=0;
    for(int j=MAX(0,-dy);j<MIN(24,24-dy);j++)for(int i=MAX(0,-dx);i<MIN(24,24-dx);i++)
     dot+=x[j*24+i]*y[(j+dy)*24+i+dx];
    best=fmin(best,1-2*dot/energy+.012*(abs(dx)+abs(dy)));
   }
   sum+=best;worst=fmax(best,worst);
  }
  double discount=a->n>=4?.6:0;
  whole=.18*whole+.82*(sum-worst*discount)/(a->n-discount);
 }
 return whole+.035*fabs(log(a->aspect/b->aspect));
}
static BOOL pictureMask(CGImageRef img,int pieces,GlyphMask*out){
 CGImageRef original=img;int w=(int)CGImageGetWidth(img),h=(int)CGImageGetHeight(img);if(!w||!h||w>4096||h>4096)return NO;
 CGColorSpaceRef cs=CGColorSpaceCreateDeviceGray();CGContextRef c=CGBitmapContextCreate(NULL,w,h,8,w,cs,(CGBitmapInfo)kCGImageAlphaNone);CGColorSpaceRelease(cs);if(!c)return NO;
 if(w>18&&h>18){img=CGImageCreateWithImageInRect(original,CGRectMake(8,8,w-16,h-16));if(!img){CGContextRelease(c);return NO;}}
 CGContextSetGrayFillColor(c,1,1);CGContextFillRect(c,CGRectMake(0,0,w,h));CGContextDrawImage(c,CGRectMake(0,0,w,h),img);if(img!=original)CGImageRelease(img);
 BOOL ok=makeMask(CGBitmapContextGetData(c),w,h,pieces,out);CGContextRelease(c);return ok;
}
static BOOL typeMask(NSFont*font,NSString*text,int pieces,GlyphMask*out){
 if(!text.length||text.length>48)return NO;
 CTFontRef f=CTFontCreateCopyWithAttributes((__bridge CTFontRef)font,80,NULL,NULL);if(!f)return NO;
 UniChar u[48];CGGlyph glyph[48];[text getCharacters:u range:NSMakeRange(0,text.length)];
 if(!CTFontGetGlyphsForCharacters(f,u,glyph,text.length)){CFRelease(f);return NO;}
 NSAttributedString*str=[[NSAttributedString alloc]initWithString:text attributes:@{NSFontAttributeName:(__bridge id)f}];CFRelease(f);
 CTLineRef line=CTLineCreateWithAttributedString((__bridge CFAttributedStringRef)str);
 CGRect bounds=CTLineGetBoundsWithOptions(line,kCTLineBoundsUseGlyphPathBounds);
 int w=ceil(bounds.size.width)+12,h=ceil(bounds.size.height)+12;
 if(w<13||h<13||w>6000||h>512){CFRelease(line);return NO;}
 CGColorSpaceRef cs=CGColorSpaceCreateDeviceGray();CGContextRef c=CGBitmapContextCreate(NULL,w,h,8,w,cs,0);CGColorSpaceRelease(cs);
 if(!c){CFRelease(line);return NO;}
 CGContextSetGrayFillColor(c,1,1);CGContextFillRect(c,CGRectMake(0,0,w,h));CGContextSetGrayFillColor(c,0,1);
 CGContextSetTextPosition(c,6-bounds.origin.x,6-bounds.origin.y);CTLineDraw(line,c);CFRelease(line);
 BOOL ok=makeMask(CGBitmapContextGetData(c),w,h,pieces,out);CGContextRelease(c);return ok;
}
static NSString*faceKey(NSString*s){
 return [[[s.lowercaseString componentsSeparatedByCharactersInSet:[NSCharacterSet alphanumericCharacterSet].invertedSet]componentsJoinedByString:@""] precomposedStringWithCanonicalMapping];
}
static NSString*typeFamily(NSFont*f){
 NSString*family=CFBridgingRelease(CTFontCopyLocalizedName((__bridge CTFontRef)f,kCTFontFamilyNameKey,NULL))?:f.familyName;
 return family.length?family:f.displayName;
}
// Corel can use the legacy style-linked family (OpenType name ID 1).
// CoreText's localized full name (4) and typographic family (16) may both differ.
static NSArray*corelFamilies(NSFont*f,BOOL*regular){
 NSData*data=CFBridgingRelease(CTFontCopyTable((__bridge CTFontRef)f,kCTFontTableName,0));
 if(data.length<6)return @[];
 const unsigned char*b=data.bytes;
 #define DBU16(i) ((NSUInteger)b[(i)]*256+b[(i)+1])
 NSUInteger n=DBU16(2),base=DBU16(4);
 if(n>(data.length-6)/12||base>data.length)return @[];
 NSMutableArray*names=[NSMutableArray array];
 for(int pass=0;pass<3;pass++)for(NSUInteger i=0;i<n;i++){
   NSUInteger off=6+12*i,p=DBU16(off),lang=DBU16(off+4),idn=DBU16(off+6),len=DBU16(off+8),start=base+DBU16(off+10);
   if((p!=3&&p!=0)||(idn!=1&&idn!=2)||!len||len>256||(len&1)||start+len>data.length)continue;
   int priority=lang==0x804?0:lang==0x409?1:2;
   if(priority!=pass||(priority==2&&lang!=0x404&&lang!=0xc04))continue;
   NSString*v=[[[NSString alloc]initWithBytes:b+start length:len encoding:NSUTF16BigEndianStringEncoding] stringByTrimmingCharactersInSet:NSCharacterSet.whitespaceAndNewlineCharacterSet];
   if(!v.length||[v rangeOfCharacterFromSet:NSCharacterSet.controlCharacterSet].location!=NSNotFound)continue;
   if(idn==2){if(regular&&[v.lowercaseString isEqual:@"regular"])*regular=YES;continue;}
   if(![names containsObject:v])[names addObject:v];
 }
 #undef DBU16
 return names;
}
static NSArray*corelNames(NSFont*f){
 CTFontRef cf=(__bridge CTFontRef)f;
 NSString*localized=CFBridgingRelease(CTFontCopyLocalizedName(cf,kCTFontFullNameKey,NULL))?:f.displayName;
 NSString*full=CFBridgingRelease(CTFontCopyName(cf,kCTFontFullNameKey))?:f.displayName;
 NSMutableArray*out=[NSMutableArray array];
 NSArray*linked=corelFamilies(f,NULL);
 for(NSString*n in linked)if(!same(faceKey(n),faceKey(typeFamily(f)))&&!same(faceKey(n),faceKey(f.familyName))&&out.count<2)[out addObject:n];
 for(NSString*n in @[localized,full,typeFamily(f),f.familyName,f.fontName])
   if(n.length&&out.count<5&&![out containsObject:n])[out addObject:n];
 return out;
}
static NSArray*fontRows(void){
 NSMutableArray*list=[NSMutableArray array];
 for(NSString*n in NSFontManager.sharedFontManager.availableFonts)@autoreleasepool{
   NSFont*f=[NSFont fontWithName:n size:22];if(!f||[n hasPrefix:@"."]||!same(f.fontName,n))continue;
   CTFontRef cf=(__bridge CTFontRef)f;
   NSString*loc=CFBridgingRelease(CTFontCopyLocalizedName(cf,kCTFontFullNameKey,NULL))?:f.displayName;
   NSString*family=CFBridgingRelease(CTFontCopyLocalizedName(cf,kCTFontFamilyNameKey,NULL))?:f.familyName;
   NSString*full=CFBridgingRelease(CTFontCopyName(cf,kCTFontFullNameKey))?:n;
   NSMutableSet*aliases=[NSMutableSet setWithArray:@[faceKey(n),faceKey(loc),faceKey(full),faceKey(f.displayName)]];
   if([faceKey(n)hasSuffix:@"regular"]||same(faceKey(n),faceKey(f.familyName))){
    [aliases addObject:faceKey(f.familyName)];[aliases addObject:faceKey(family)];
   }
   [list addObject:@{@"name":loc?:n,@"ps":n,@"aliases":aliases,@"fam":@[faceKey(family),faceKey(f.familyName)],@"index":faceKey(F(@"%@ %@ %@ %@ %@",n,loc,full,family,f.familyName))}];
 }
 return list;
}
static NSArray*freeRows(NSDictionary*db){
 NSMutableArray*rows=[NSMutableArray array];
 for(NSArray*f in db[@"fonts"]){
  NSString*path=f[0],*file=path.lastPathComponent,*stem=file.stringByDeletingPathExtension;
  NSString*alias=f[1],*nickname=@"";
  if(f.count>3&&[f[3] containsString:@"/maoken-fonts/"]){
    nickname=[alias isEqual:@"械黑GB"]?F(@"%@ · %@",alias,[stem componentsSeparatedByString:@"-"].lastObject):alias;
  }else if(f.count>3&&[f[3] containsString:@"/wordshub/"]){nickname=alias;}else if(f.count>3){
    NSString*wt=[stem componentsSeparatedByString:@"-"].lastObject;
    nickname=F(@"%@ %@ %@",alias,[stem containsString:@"CN-"]?@"CN":@"SC",wt);
  }else if(alias.length)nickname=F(@"%@ · %@",[alias componentsSeparatedByString:@" "].firstObject,stem);
  NSString*base=f.count>3?f[3]:F(@"https://raw.githubusercontent.com/google/fonts/%@/",db[@"sha"]);
  NSString*license=f.count>3?f[4]:F(@"%@%@/OFL.txt",base,path.stringByDeletingLastPathComponent);
  [rows addObject:@{@"name":nickname.length?nickname:stem,@"file":file,@"size":f[2],@"url":F(@"%@%@",base,[path stringByAddingPercentEncodingWithAllowedCharacters:NSCharacterSet.URLPathAllowedCharacterSet]),@"ofl":license,@"index":faceKey(F(@"%@ %@ %@",stem,nickname,alias)),@"alias":alias,@"category":db[@"categories"][file]?:@"其他"}];
 }
 return rows;
}
static NSDictionary*installedFace(NSArray*locals,NSString*name){
 NSString*k=faceKey(name);if(!k.length)return nil;
 for(NSDictionary*r in locals)if(same(r[@"ps"],name))return r;
 for(NSDictionary*r in locals)if([r[@"aliases"]containsObject:k])return r;
 return nil;
}
static NSString*inferText(NSData*img){
 VNRecognizeTextRequest*r=[VNRecognizeTextRequest new];r.recognitionLevel=VNRequestTextRecognitionLevelAccurate;r.recognitionLanguages=@[@"zh-Hans",@"zh-Hant",@"en-US"];r.usesLanguageCorrection=NO;
 VNImageRequestHandler*h=[[VNImageRequestHandler alloc]initWithData:img options:@{}];if(![h performRequests:@[r] error:NULL])return nil;
 VNRecognizedTextObservation*best=nil;
 for(VNRecognizedTextObservation*o in r.results)if(!best||o.boundingBox.size.height>best.boundingBox.size.height)best=o;
 return [best topCandidates:1].firstObject.string;
}
static NSArray*onlineRows(NSData*data){
 NSDictionary*obj=[NSJSONSerialization JSONObjectWithData:data options:0 error:NULL];if(![obj isKindOfClass:NSDictionary.class])return nil;
 NSArray*items=obj[@"data"];if(![items isKindOfClass:NSArray.class]||items.count<1||![items[0]isKindOfClass:NSDictionary.class])return nil;
 NSArray*hits=items[0][@"confidences"];if(![hits isKindOfClass:NSArray.class])return nil;
 NSMutableArray*out=[NSMutableArray array];
 for(NSUInteger i=0;i<hits.count;i++){
  if(![hits[i]isKindOfClass:NSDictionary.class])continue;
  NSString*raw=hits[i][@"label"];if(![raw isKindOfClass:NSString.class]||raw.length>512)continue;
  NSString*name=raw.lastPathComponent.stringByDeletingPathExtension;
  NSMutableDictionary*row=[@{@"name":name,@"index":faceKey(raw)}mutableCopy];
  [out addObject:row];
 }
 return out;
}

// Preview only. Test the selected face directly so system fallback cannot hide missing glyphs.
static NSString*visibleSample(NSFont*f,NSString*t,NSString**missing){
 NSMutableString*out=[NSMutableString string];
 NSMutableOrderedSet*absent=[NSMutableOrderedSet orderedSet];
 NSCharacterSet*spaces=NSCharacterSet.whitespaceAndNewlineCharacterSet;
 [t enumerateSubstringsInRange:NSMakeRange(0,t.length) options:NSStringEnumerationByComposedCharacterSequences usingBlock:^(NSString*cluster,NSRange range,NSRange enclosing,BOOL*stop){
  if(![cluster stringByTrimmingCharactersInSet:spaces].length){if(out.length)[out appendString:@" "];return;}
  NSString*c=cluster.precomposedStringWithCanonicalMapping;
  UniChar chars[128];CGGlyph glyphs[128];BOOL ok=NO;
  if(c.length<=128){[c getCharacters:chars range:NSMakeRange(0,c.length)];ok=CTFontGetGlyphsForCharacters((__bridge CTFontRef)f,chars,glyphs,c.length);}
  if(ok)[out appendString:c];else [absent addObject:cluster];
 }];
 *missing=[absent.array componentsJoinedByString:@""];
 return [out stringByTrimmingCharactersInSet:spaces];
}
static NSDictionary *freeFace(NSArray*catalog,NSString*name){
 NSString*k=faceKey(name);if(!k.length)return nil;
 for(NSDictionary*r in catalog){
  NSString*base=faceKey([r[@"file"]stringByDeletingPathExtension]);
  if(same(k,base)||same(k,faceKey(r[@"name"]))||same(base,F(@"%@regular",k)))return r;
  NSString*alias=[r[@"alias"] componentsSeparatedByString:@" "].firstObject;
  if(alias.length&&same(k,faceKey(alias))&&[base hasSuffix:@"regular"]&&![base containsString:@"mono"])return r;
 }
 return nil;
}
