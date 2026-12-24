#import <Accelerate/Accelerate.h>
#import <ImageIO/ImageIO.h>
static NSString*studioJSON(id obj){
 NSData*d=[NSJSONSerialization dataWithJSONObject:obj options:0 error:nil];
 return d?[[NSString alloc]initWithData:d encoding:4]:@"{}";
}
static NSString*studioURL(NSData*d){return d?[@"data:image/png;base64," stringByAppendingString:[d base64EncodedStringWithOptions:0]]:@"";}
static NSData*studioBytes(NSString*s){
 if(![s isKindOfClass:NSString.class]||![s hasPrefix:@"data:image/png;base64,"])return nil;
 return [[NSData alloc]initWithBase64EncodedString:[s substringFromIndex:22] options:0];
}
static NSData*studioPNG(CGImageRef im){
 if(!im)return nil;
 NSMutableData*out=[NSMutableData data];CGImageDestinationRef d=CGImageDestinationCreateWithData((__bridge CFMutableDataRef)out,CFSTR("public.png"),1,NULL);
 CGImageDestinationAddImage(d,im,NULL);BOOL ok=CGImageDestinationFinalize(d);CFRelease(d);return ok?out:nil;
}
static NSData*studioThumb(NSImage*im,double limit,NSInteger*width,NSInteger*height){
 if(!im||im.size.width<=0||im.size.height<=0)return nil;
 NSImageRep*rep=im.representations.firstObject;
 BOOL pdf=[rep isKindOfClass:NSPDFImageRep.class];
 double w=pdf?im.size.width*2:MAX(1,rep.pixelsWide),h=pdf?im.size.height*2:MAX(1,rep.pixelsHigh);
 *width=w;*height=h;CGFloat scale=pdf&&limit==1000?limit/MAX(w,h):MIN(1,limit/MAX(w,h));NSInteger W=MAX(1,round(w*scale)),Hh=MAX(1,round(h*scale));
 NSBitmapImageRep*bitmap=[[NSBitmapImageRep alloc]initWithBitmapDataPlanes:NULL pixelsWide:W pixelsHigh:Hh bitsPerSample:8 samplesPerPixel:4 hasAlpha:YES isPlanar:NO colorSpaceName:NSDeviceRGBColorSpace bytesPerRow:0 bitsPerPixel:0];
 [NSGraphicsContext saveGraphicsState];NSGraphicsContext.currentContext=[NSGraphicsContext graphicsContextWithBitmapImageRep:bitmap];
 [im drawInRect:RECT(0,0,W,Hh)];[NSGraphicsContext restoreGraphicsState];return studioPNG(bitmap.CGImage);
}
// Compare the visible RGB value, compensating for premultiplied alpha.
static BOOL pressMask(uint8_t*rgba,uint8_t*out,size_t w,size_t h,int threshold,int grow){
 size_t n=w*h,used=0;
 for(size_t i=0;i<n;i++){out[i]=rgba[i*4+3];used+=out[i]>0;}
 if(!used)return NO;
 if(threshold>=0){
  for(size_t i=0;i<n;i++){
   const uint8_t*p=rgba+4*i;
   if(MAX(MAX(p[0],p[1]),p[2])*255<=threshold*p[3])out[i]=0;
  }
 }
 if(grow){
  int span=2*abs(grow)+1;
  vImage_Buffer src={out,h,w,w},dst={rgba,h,w,w};
  if(span>w||span>h)return NO;
  vImage_Error e=grow>0?vImageMax_Planar8(&src,&dst,NULL,0,0,span,span,0):vImageMin_Planar8(&src,&dst,NULL,0,0,span,span,0);
  if(e)return NO;memcpy(out,rgba,n);
 }
 for(size_t i=0;i<n;i++)out[i]=255-out[i];
 return YES;
}
static NSDictionary*pressPNG(NSString*file,int black,int grow){
 CGImageSourceRef src=CGImageSourceCreateWithURL((__bridge CFURLRef)[NSURL fileURLWithPath:file],NULL);if(!src)return nil;
 CGImageRef im=CGImageSourceCreateImageAtIndex(src,0,NULL);CFRelease(src);if(!im)return nil;
 size_t w=CGImageGetWidth(im),h=CGImageGetHeight(im),n=w*h;if(n>85000000||!n){CGImageRelease(im);return nil;}
 CGColorSpaceRef rgb=CGColorSpaceCreateDeviceRGB();
 CGContextRef ctx=CGBitmapContextCreate(NULL,w,h,8,4*w,rgb,kCGImageAlphaPremultipliedLast|kCGBitmapByteOrder32Big);CGColorSpaceRelease(rgb);
 if(!ctx){CGImageRelease(im);return nil;}
 CGContextDrawImage(ctx,CGRectMake(0,0,w,h),im);CGImageRelease(im);
 uint8_t*gray=malloc(n);BOOL ok=gray&&pressMask(CGBitmapContextGetData(ctx),gray,w,h,black,grow);CGContextRelease(ctx);
 if(!ok){free(gray);return nil;}
 NSUInteger area=0;for(size_t i=0;i<n;i++)area+=255-gray[i];
 CGColorSpaceRef space=CGColorSpaceCreateDeviceGray();ctx=CGBitmapContextCreate(gray,w,h,8,w,space,(CGBitmapInfo)kCGImageAlphaNone);CGColorSpaceRelease(space);
 CGImageRef mask=CGBitmapContextCreateImage(ctx);NSData*data=studioPNG(mask);CGImageRelease(mask);CGContextRelease(ctx);free(gray);
 if(![data writeToFile:file atomically:YES])return nil;
 return @{@"pw":@(w),@"ph":@(h),@"percent":@(area*100./255/n)};
}
static NSData*pressPDF(NSDictionary*o){
 NSImage*form=[[NSImage alloc]initWithData:studioBytes(o[@"png"])];if(!form)return nil;
 CGFloat K=72/25.4;
 CGRect page=CGRectMake(0,0,[o[@"width"]doubleValue]*K,[o[@"height"]doubleValue]*K);
 NSMutableData*pdf=[NSMutableData data];CGDataConsumerRef dst=CGDataConsumerCreateWithCFData((__bridge CFMutableDataRef)pdf);
 CGContextRef ctx=CGPDFContextCreate(dst,&page,NULL);CGDataConsumerRelease(dst);
 CGPDFContextBeginPage(ctx,NULL);CGContextSetRGBFillColor(ctx,1,1,1,1);CGContextFillRect(ctx,page);
 CGContextDrawImage(ctx,page,[form CGImageForProposedRect:NULL context:nil hints:nil]);
 CGPDFContextEndPage(ctx);CGPDFContextClose(ctx);CGContextRelease(ctx);return pdf;
}

// Render installed fonts through Core Text, including families unavailable to WKWebView.
static NSData*proofTextImage(NSDictionary*m){
 NSInteger w=[m[@"w"] integerValue],h=[m[@"h"] integerValue];
 if(w<1||h<1||w>2401||h>6001||w*h>11600000)return nil;
 NSFontManager*fm=NSFontManager.sharedFontManager;
 NSFont*regular=[fm fontWithFamily:m[@"family"] traits:0 weight:5 size:32]?:[NSFont fontWithName:m[@"family"] size:32]?:[NSFont systemFontOfSize:32];
 NSFont*bold=[fm convertFont:regular toHaveTrait:NSBoldFontMask]?:regular;
 CGColorSpaceRef cs=CGColorSpaceCreateWithName(kCGColorSpaceSRGB);
 CGContextRef ctx=CGBitmapContextCreate(NULL,w,h,8,0,cs,(CGBitmapInfo)kCGImageAlphaPremultipliedLast);CGColorSpaceRelease(cs);
 if(!ctx)return nil;
 for(NSArray*r in m[@"rows"]){
  if(r.count<7)continue;
  double size=[r[2] doubleValue];if(size<=0||size>1000)continue;
  BOOL heavy=[r[4] boolValue];NSFont*f=[fm convertFont:heavy?bold:regular toSize:size];
  NSColor*color=[r[5] isEqual:@"#fff"]?NSColor.whiteColor:C(@"201b18");
  NSDictionary*attrs=@{NSFontAttributeName:f,NSForegroundColorAttributeName:color,NSStrokeColorAttributeName:color,NSStrokeWidthAttributeName:heavy?@(-2.8):@0};
  NSAttributedString*str=[[NSAttributedString alloc]initWithString:r[3] attributes:attrs];
  CTLineRef line=CTLineCreateWithAttributedString((__bridge CFAttributedStringRef)str);
  double width=CTLineGetTypographicBounds(line,NULL,NULL,NULL),limit=[r[6] doubleValue];
  CGContextSaveGState(ctx);
  CGContextTranslateCTM(ctx,[r[0] doubleValue],h-[r[1] doubleValue]);
  if(width>0&&limit>0)CGContextScaleCTM(ctx,limit/width,1);
  CGContextSetTextMatrix(ctx,CGAffineTransformIdentity);CGContextSetTextPosition(ctx,0,0);CTLineDraw(line,ctx);
  CGContextRestoreGState(ctx);CFRelease(line);
 }
 CGImageRef im=CGBitmapContextCreateImage(ctx);NSData*d=studioPNG(im);CGImageRelease(im);CGContextRelease(ctx);return d;
}
