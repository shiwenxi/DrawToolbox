// Store design coordinates once. All subsequent layouts start from those
// coordinates, including after a tab switch or a round trip through mini mode.
-(void)flowChildren:(NSView*)parent width:(CGFloat)base height:(CGFloat)height dx:(CGFloat)dx dy:(CGFloat)dy{
 if(!designRects)designRects=[NSMapTable weakToStrongObjectsMapTable];
 CGFloat inset=base==W?16:0,scale=dx/MAX(1,base-2*inset);
 for(NSView*v in parent.subviews){
  NSValue*saved=[designRects objectForKey:v];
  if(!saved){saved=[NSValue valueWithRect:v.frame];[designRects setObject:saved forKey:v];}
  NSRect r=saved.rectValue,z=r;
  if(v==diagram||v==hint||v==objectColorKey||v==sampleColorKey||v==mixHint||v==fontList){
   if(v==diagram)r=mode==13?RECT(16,78,320,90):RECT(16,45,320,110);
   if(v==hint)r=mode==4?RECT(181,191,160,23):RECT(16,180,320,28);
   if(v==objectColorKey)r=library?RECT(224,10,67,32):RECT(188,10,64,32);
   if(v==sampleColorKey)r=library?RECT(296,10,40,32):RECT(256,10,38,32);
   if(v==mixHint)r=RECT(16,355,mode==9?200:320,21);
   if(v==fontList)r.size.height=v.frame.size.height;
   z=r;
  }
  CGFloat x=r.origin.x,y=r.origin.y;
  if(x==0&&r.size.width==base)z.size.width+=dx;
  else{
   CGFloat left=cap((x-inset)*scale,0,dx),right=cap((NSMaxX(r)-inset)*scale,0,dx);
   z.origin.x+=round(left);z.size.width+=round(right)-round(left);
  }
  if(v==wheel){
   CGFloat side=MIN(dx,dy);
   z=RECT(48+dx/2-side/2,64+dy/2-side/2,256+side,256+side);
  }else if(parent==skinPage){
   if(y>=320)z.origin.y+=dy;
  }else if(parent==measureView||parent==barcodePage){
   if(v==diagram||v==angleView||v==barcodePreview)z.size.height+=dy;
   else if(y>=(parent==measureView?169:219))z.origin.y+=dy;
  }else if(parent==colorView){
   if(y==73)z.size.height+=dy;
  }else if(parent.superview==colorView&&height==494){
   if(y>=348)z.origin.y+=dy;
   else if(y>=55){z.origin.y+=floor((y-55)/72)*dy/4;if(r.size.height==41)z.size.height+=dy/4;}
  }else if(dy>0){
   CGFloat pos=cap((y-12)/MAX(1,height-55),0,1);
   z.origin.y+=round(pos*dy);
  }
  v.frame=z;
  if(v==wheel)v.bounds=RECT(0,0,256,256);
  if(v==angleView){
   CGFloat fit=MIN(z.size.width/320,z.size.height/110);
   v.bounds=RECT(0,0,z.size.width/fit,z.size.height/fit);
   [v.subviews.firstObject setFrameOrigin:NSMakePoint(193+(NSWidth(v.bounds)-320)/2,68+(NSHeight(v.bounds)-110)/2)];
   v.needsDisplay=YES;
  }else if(v==diagram||v==barcodePreview)v.needsDisplay=YES;
  else if([v isMemberOfClass:Surface.class]&&v.subviews.count){
   [self flowChildren:v width:r.size.width height:r.size.height dx:z.size.width-r.size.width dy:z.size.height-r.size.height];
  }else if([v isMemberOfClass:NSView.class]&&[v.subviews.firstObject isKindOfClass:NSTextField.class]){
   NSView*t=v.subviews.firstObject;
   [t setFrameSize:NSMakeSize(MAX(1,z.size.width-10),t.frame.size.height)];
  }
 }
}
-(void)layoutTools{
 if(!mode||mode==10||mode==15)return;
 CGFloat dx=MAX(0,rootView.bounds.size.width-W),dy=MAX(0,rootView.bounds.size.height-logicalHeight);
 for(SortStrip*strip in @[subMeasure,subColor,subCode])if(!strip.hidden){
  strip.frame=RECT(0,H,W+dx,40);
  CGFloat width=(324+dx)/strip.buttons.count-4;
  NSArray*order=[PREF arrayForKey:strip.pref];
  for(DragKey*b in strip.buttons){
   NSInteger i=[order indexOfObject:@(b.tag)];
   if(i==NSNotFound)i=b.tag;
   b.frame=RECT(16+i*(width+4),6,width,30);
  }
 }
 NSView*v=mode==14?linePanel:!subMeasure.hidden?measureView:mode==2?colorView:mode==7?auditPage:(mode==8||mode==9)?mixer:mode==6?barcodePage:mode==11?skinPage:helpView;
 CGFloat h=v==measureView?401:v==linePanel?400:v==colorView?567:v==auditPage?441:v==mixer?436:v==barcodePage?605:v==skinPage?385:456;
 [v setFrameSize:NSMakeSize(W+dx,h+dy)];
 [self flowChildren:v width:W height:h dx:dx dy:dy];
}
