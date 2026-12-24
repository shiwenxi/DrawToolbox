#import <CoreImage/CoreImage.h>
// Matrix coordinates run from top left. Core Image renders from bottom left.
static NSString*qrBits(CIImage*im,int n){
 CGRect r=im.extent;int w=ceil(r.size.width),h=ceil(r.size.height);
 if(w<n||h<n||w>5000||h>5000)return nil;
 NSMutableData*d=[NSMutableData dataWithLength:w*h*4];unsigned char*p=d.mutableBytes;
 CGColorSpaceRef cs=CGColorSpaceCreateDeviceRGB();
 [[CIContext contextWithOptions:nil]render:im toBitmap:p rowBytes:w*4 bounds:r format:kCIFormatRGBA8 colorSpace:cs];CGColorSpaceRelease(cs);
 NSMutableData*grid=[NSMutableData dataWithLength:n*n];unsigned char*g=grid.mutableBytes;int lo=255,hi=0;
 for(int y=0;y<n;y++)for(int x=0;x<n;x++){
  int sum=0;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
   int X=(x+.5+i*.14)*w/n,Y=(n-y-.5+j*.14)*h/n;
   unsigned char*q=p+4*(Y*w+X);sum+=255-q[3]+(q[0]*3+q[1]*6+q[2])/10;
  }
  int gray=sum/9;lo=MIN(lo,gray);hi=MAX(hi,gray);g[y*n+x]=gray;
 }
 for(int i=0;i<n*n;i++)g[i]=g[i]<(hi+lo)/2?'1':'0';
 return [[NSString alloc]initWithData:grid encoding:NSASCIIStringEncoding];
}
static VNBarcodeObservation*qrScan(CIImage*im){
 VNDetectBarcodesRequest*r=[VNDetectBarcodesRequest new];r.usesCPUOnly=YES;r.symbologies=@[VNBarcodeSymbologyQR];
 VNImageRequestHandler*h=[[VNImageRequestHandler alloc]initWithCIImage:im options:@{}];
 NSError*err=nil;if(![h performRequests:@[r] error:&err]||r.results.count!=1){return nil;}
 return r.results.firstObject;
}
static CIImage*qrRender(NSString*bits){
 int n=round(sqrt(bits.length)),w=n+8;NSMutableData*d=[NSMutableData dataWithLength:w*w*4];unsigned char*p=d.mutableBytes;memset(p,255,d.length);
 for(int i=0;i<bits.length;i++)if([bits characterAtIndex:i]=='1')memset(p+4*((n+3-i/n)*w+4+i%n),0,3);
 CGColorSpaceRef cs=CGColorSpaceCreateDeviceRGB();
 CIImage*im=[CIImage imageWithBitmapData:d bytesPerRow:w*4 size:CGSizeMake(w,w) format:kCIFormatRGBA8 colorSpace:cs];CGColorSpaceRelease(cs);
 return [im.imageBySamplingNearest imageByApplyingTransform:CGAffineTransformMakeScale(10,10)];
}
static NSDictionary*qrProcess(NSData*png,NSString*input,BOOL high){
 NSString*bits=nil,*text=input;
 if(png){
  CIImage*im=[CIImage imageWithData:png];if(!im)return nil;
  VNBarcodeObservation*hit=qrScan(im);
  if(![hit.barcodeDescriptor isKindOfClass:CIQRCodeDescriptor.class])return nil;
  text=hit.payloadStringValue;
  int n=17+4*(int)((CIQRCodeDescriptor*)hit.barcodeDescriptor).symbolVersion;
  if(n<21||n>177)return nil;
  CIVector*(^point)(CGPoint)=^CIVector*(CGPoint a){return [CIVector vectorWithX:a.x*im.extent.size.width Y:a.y*im.extent.size.height];};
  CIImage*rect=[im imageByApplyingFilter:@"CIPerspectiveCorrection" withInputParameters:@{@"inputTopLeft":point(hit.topLeft),@"inputTopRight":point(hit.topRight),@"inputBottomLeft":point(hit.bottomLeft),@"inputBottomRight":point(hit.bottomRight)}];
  bits=qrBits(rect,n);
 }else{
  if(!input.length||[input lengthOfBytesUsingEncoding:4]>2300)return nil;
  CIFilter*f=[CIFilter filterWithName:@"CIQRCodeGenerator"];[f setValue:[input dataUsingEncoding:4] forKey:@"inputMessage"];[f setValue:(high?@"H":@"M") forKey:@"inputCorrectionLevel"];
  CIImage*im=f.outputImage;if(!im)return nil;
  CGRect inner=CGRectInset(im.extent,1,1);bits=qrBits([im imageByCroppingToRect:inner],(int)inner.size.width);
 }
 if(!bits.length||!text.length)return nil;
 int side=round(sqrt(bits.length));
 // Normalize the orientation so the three custom eyes replace the real finder patterns.
 int best=10000;NSString*chosen=bits;
 for(int r=0;r<4;r++){
  int miss=0;
  for(int z=0;z<3;z++)for(int y=0;y<7;y++)for(int x=0;x<7;x++){
   int edge=MIN(MIN(x,6-x),MIN(y,6-y));
   if([bits characterAtIndex:((z==2?side-7:0)+y)*side+(z==1?side-7:0)+x]!=(edge==1?'0':'1'))miss++;
  }
  if(miss<best){best=miss;chosen=bits;}
  NSMutableData*d=[NSMutableData dataWithLength:bits.length];char*p=d.mutableBytes;
  for(int y=0;y<side;y++)for(int x=0;x<side;x++)p[x*side+side-y-1]=[bits characterAtIndex:y*side+x];
  bits=[[NSString alloc]initWithData:d encoding:NSASCIIStringEncoding];
 }
 bits=chosen;
 BOOL wx=NO;
 if(png&&side>=33){
  int center=side/2,blank=0,solid=0;
  for(int j=-5;j<=5;j++)for(int i=-5;i<=5;i++){
   int ring=MAX(abs(i),abs(j));BOOL dark=[bits characterAtIndex:(center+j)*side+center+i]=='1';
   if(ring==5&&!dark)blank++;if(ring==4&&dark)solid++;
  }
  wx=blank>=37&&solid>=26;
 }
 VNBarcodeObservation*check=qrScan(qrRender(bits));
 if(![check.payloadStringValue isEqual:text])return nil;
 return @{@"bits":bits,@"text":text,@"original":@(png!=nil),@"wechat":@(wx)};
}
