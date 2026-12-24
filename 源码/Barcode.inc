- (void)buildBarcode{
 Surface*v=barcodePage;
 label(v,@"EAN-13 商品条码",RECT(16,10,200,22),15,white,.36);
 key(v,RECT(242,8,94,26),@"恢复尺寸",nil,self,@selector(resetBarcode:),cell,soft);
 numberBox=entry(v,RECT(16,40,218,34),[PREF stringForKey:@"eanValue"]?:@"69",self,@selector(refreshBarcode:));
 numberBox.font=[NSFont monospacedSystemFontOfSize:16 weight:.18];
 checkKey=key(v,RECT(242,40,94,34),@"校验位",nil,self,@selector(fixBarcode:),cell,mint);
 barcodePreview=[[BarcodeView alloc]initWithFrame:RECT(16,84,320,134)];barcodePreview->unit=[PREF doubleForKey:@"eanModule"];
 if(!(barcodePreview->unit>=.08&&barcodePreview->unit<=3))barcodePreview->unit=.33;
 tone(barcodePreview,@"E1EFE6",8);[v addSubview:barcodePreview];
 barcodeNote=label(v,@"",RECT(16,264,323,20),11,mint,.16);
 fontSearch=entry(v,RECT(16,288,102,29),@"",self,@selector(searchFont:));fontSearch.placeholderString=@"搜索字体";
 NSArray*fonts=[[NSFontManager sharedFontManager]availableFontFamilies];
 fontFamilies=fonts;barcodeFont=popup(v,122,288,217,fonts,0,self);barcodeFont.action=@selector(refreshBarcode:);
 [barcodeFont selectItemWithTitle:@"Helvetica"];[barcodeFont selectItemWithTitle:@"Arial"];
 NSString*oldFont=[PREF stringForKey:@"eanFont"];if(oldFont&&[fonts containsObject:oldFont])[barcodeFont selectItemWithTitle:oldFont];
 NSArray*captions=@[@"长条",@"短条",@"左",@"右",@"上",@"下"];
 NSArray*defaults=@[@"24.5",@"22.85",@"3.63",@"2.31",@"1.5",@"2.5"];
 label(v,@"黑条到白底边缘的距离 (mm)",RECT(16,403,300,19),12,white,.25);
 for(int i=0;i<6;i++){
   double x=16+(i<2?i:i-2)*82,y=i<2?345:423,w=74;
   label(v,captions[i],RECT(x,y,w,19),12,soft,.15);
   sizesEAN[i]=entry(v,RECT(x,y+22,w,30),[PREF stringForKey:F(@"eanSize%d",i)]?:defaults[i],self,@selector(refreshBarcode:));
 }
 label(v,@"条高与白框尺寸 (mm)    ·    A 自动",RECT(16,323,300,19),12,white,.25);
 label(v,@"总宽",RECT(180,345,74,19),12,mint,.2);
 label(v,@"总高",RECT(262,345,74,19),12,mint,.2);
 frameWidth=entry(v,RECT(180,367,74,30),@"",self,@selector(refreshBarcode:));
 frameWidth.toolTip=@"调整左右白边，保留条宽和间距。";
 frameHeight=entry(v,RECT(262,367,74,30),@"",self,@selector(refreshBarcode:));
 frameHeight.toolTip=@"调整上下白边，保留黑条高度和数字空间。";
 label(v,@"数字尺寸 (mm) · 字距和首位偏移填 0 自动",RECT(16,481,320,19),12,white,.22);
 for(int i=0;i<4;i++){
   label(v,@[@"字高",@"字距",@"距短条",@"首位偏移"][i],RECT(16+i*82,502,78,19),12,soft,.16);
   digitBox[i]=entry(v,RECT(16+i*82,523,74,30),[PREF stringForKey:(i==1?@"eanPitch":F(@"eanDigit%d",i))]?:@[@"2.75",@"0",@"0.33",@"0"][i],self,@selector(refreshBarcode:));
 }
 digitBox[1].toolTip=@"六位组内相邻数字的目标中心距（mm），0 自动按黑条排。字形保持原比例。";
 digitBox[3].toolTip=@"首位数字中心距第一根黑条左侧的距离，数值越大越靠左。";
 key(v,RECT(16,561,155,30),@"识别选中条码",nil,self,@selector(scanBarcode:),cell,mint).toolTip=@"识别图片、矢量或数字文字，会替换剪贴板";
 key(v,RECT(179,561,157,30),@"读取条码设置",nil,self,@selector(readBarcode:),cell,white).toolTip=@"支持外部 EAN-13 矢量和图片。读取会使用剪贴板，图片需执行两次脚本。";
 newEAN=key(v,RECT(16,602,155,36),@"插入新条码",nil,self,@selector(placeBarcode:),mint,@"FFFFFF");
 editEAN=key(v,RECT(179,602,157,36),@"更新选中条码",nil,self,@selector(placeBarcode:),cell,white);
 [self buildEANLocks];[self installEANLayout];[self buildSearch];[self refreshBarcode:nil];
 for(NSView*child in v.subviews)if(child.frame.origin.y>=260)[child setFrameOrigin:NSMakePoint(child.frame.origin.x,child.frame.origin.y-40)];
}
- (void)resetBarcode:(id)sender{
 if(eanLocks){[self message:@"请先解锁固定尺寸再恢复默认值。"];return;}for(int i=0;i<4;i++)digitBox[i].stringValue=@[@"2.75",@"0",@"0.33",@"0"][i];typeLayout=nil;centerEAN=NO;eanAuto=0;barcodePreview->unit=.33;externalEAN=NO;NSArray*d=@[@"24.5",@"22.85",@"3.63",@"2.31",@"1.5",@"2.5"];
 for(int i=0;i<6;i++)sizesEAN[i].stringValue=d[i];[self installEANLayout];[self refreshBarcode:nil];
}
- (void)fixBarcode:(id)sender{
 if(correctEAN){numberBox.stringValue=correctEAN;[self refreshBarcode:nil];}
}
// Keep bars and digit scale intact. Grow only the sides that clip the ink.
// A locked total can borrow spare space from the opposite, unlocked side.
- (NSString*)containEAN{
 double*m=barcodePreview->mm,*d=barcodePreview->digit,u=barcodePreview->unit;
 double x[6];memcpy(x,m,sizeof x);
 double runs[15]={0};BOOL measured=typeLayout.length==91;
 if(measured)for(int i=0;i<15;i++){
   char hex[7]={0};memcpy(hex,typeLayout.UTF8String+1+6*i,6);
   runs[i]=(strtol(hex,NULL,16)-8388608)/1000.;
 }
 NSFont*f=[NSFont fontWithName:barcodeFont.titleOfSelectedItem size:100]?:[NSFont monospacedSystemFontOfSize:100 weight:0];
 CTFontRef face=(__bridge CTFontRef)f;
 UniChar ch=[correctEAN characterAtIndex:0];CGGlyph glyph;
 double th=measured?runs[2]:d[0],half=th*.36;
 if(CTFontGetGlyphsForCharacters(face,&ch,&glyph,1)){
   CGRect b=CTFontGetBoundingRectsForGlyphs(face,kCTFontOrientationHorizontal,&glyph,NULL,1);
   if(b.size.height>0)half=th*b.size.width/(2*b.size.height);
 }
 double depth=d[0]+d[2],lead=measured?-runs[0]:d[3];
 if(measured)for(int j=0;j<15;j+=5)depth=fmax(depth,runs[j+2]+runs[j+3]);
 double need[6]={0,0,fmin(2,6*u),0,0,0};
 if(!centerEAN){
   need[2]=fmax(need[2],lead>0?lead+half:2*half);
   need[5]=fmax(0,m[1]+depth-m[0]);
   if(measured)for(int j=5;j<15;j+=5){
     need[2]=fmax(need[2],runs[j+1]/2-runs[j]);
     need[3]=fmax(need[3],runs[j]+runs[j+1]/2-95*u);
   }
 }else{
   need[2]=fmax(need[2],(lead>0?lead:5.5*u)+half-m[3]);
   need[5]=fmax(0,m[1]+depth-m[0]-m[4]);
 }
 for(int i=2;i<=5;i++){
   if(x[i]+.00001>=need[i])continue;
   if(eanLocks&(1u<<i))return @"数字超出已锁边距，请先解锁。";
   double target=ceil((need[i]+.05)*1000)/1000;
   if(eanLocks&(i<4?64:128)){
     int other=i^1;double avail=x[other]-need[other];
     target=fmin(target,x[i]+floor(avail*1000+.0001)/1000);
     if((eanLocks&(1u<<other))||target+.00001<need[i])return @"白框已锁且空间不足，请解锁总宽或总高。";
     x[other]-=target-x[i];
   }
   if(target>200)return @"数字超出可用白框尺寸。";
   x[i]=target;
 }
 if(memcmp(m,x,sizeof x)){
   for(int i=2;i<=5;i++)if(x[i]!=m[i])[self eanField:i].stringValue=F(@"%.3f",x[i]);
   memcpy(m,x,sizeof x);memcpy(layoutEAN,x,sizeof x);
   layoutEAN[6]=95*u+x[2]+x[3];layoutEAN[7]=x[0]+x[4]+x[5];
   frameWidth.stringValue=F(@"%g",layoutEAN[6]);frameHeight.stringValue=F(@"%g",layoutEAN[7]);lastSize=-1;
 }
 return nil;
}
- (void)refreshBarcode:(id)sender{
 if(sender==barcodeFont){[self hideFontList];}
 for(int i=0;i<4;i++)if(sender==digitBox[i])typeLayout=nil;
 if(sender==numberBox){pickTicket++;readingEAN=scanningEAN=NO;}
 NSString*input=[[numberBox.stringValue stringByTrimmingCharactersInSet:[NSCharacterSet whitespaceAndNewlineCharacterSet]]stringByReplacingOccurrencesOfString:@" " withString:@""];
 correctEAN=eanCode(input);BOOL mismatch=correctEAN&&input.length==13&&!same(input,correctEAN);
 NSString*error=!correctEAN?@"输入 12 位自动补末位，或输入完整的 13 位。":nil;
 paint(checkKey,correctEAN?F(mismatch?@"修正为 %c":input.length==12?@"补全 %c":@"校验通过 %c",correctEAN.UTF8String[12]):@"校验位",cell,mismatch?@"A74C0D":mint,12);
 checkKey.enabled=correctEAN!=nil;
 double*d=barcodePreview->digit;
 for(int i=0;i<4;i++){
   NSString*s=[digitBox[i].stringValue stringByReplacingOccurrencesOfString:@"," withString:@"."];
   char*end=NULL;double v=strtod(s.UTF8String,&end);
   if(!s.length||*end||strspn(s.UTF8String,"0123456789.")!=s.length||!isfinite(v)||v<0||v>200||(i==0&&v<.1)){
     error=@"数字尺寸请填有效毫米数，字高至少 0.1 mm。";break;
   }
   d[i]=round(v*1000)/1000;
 }
 for(int i=0;i<8;i++)if(sender==[self eanField:i]&&!((eanLocks|eanAuto)&(1u<<i)))pendingSize=i;
 double previousUnit=barcodePreview->unit;
 if(pendingSize>=0)[self solveEAN:pendingSize];
 if(fabs(previousUnit-barcodePreview->unit)>.000001)typeLayout=nil;
 barcodePreview.layout=typeLayout;
 if(layoutError)error=layoutError;
 double*m=barcodePreview->mm,span=95*barcodePreview->unit;
 if(!error&&m[0]<m[1])error=@"长条高度不能小于短条高度。";
 if(!error&&!mismatch)error=[self containEAN];
 if(!error&&!centerEAN&&m[0]+m[5]+.00001<m[1]+d[0]+d[2])error=F(@"请把下边距增至 %.2f mm 以上，避免数字被裁。",ceil((m[1]+d[0]+d[2]-m[0])*100)/100);
 if(!error&&d[1]>8*barcodePreview->unit+.00001)error=@"字距过大，请减小或填 0 自动排版。";
 if(!error&&!centerEAN&&d[3]>m[2])error=@"请减小首位偏移或增加左边距。";
 for(int i=0;i<8;i++){
   NSTextField*field=[self eanField:i];
   BOOL centered=centerEAN&&i>=2&&i<=5;
   if(centered||(eanAuto&(1u<<i))){
     field.stringValue=@"自动";
     field.toolTip=centered?@"按实际内容居中":F(@"自动计算 · %g mm",layoutEAN[i]);
   }else if(same(field.stringValue,@"自动")){
     field.stringValue=F(@"%g",layoutEAN[i]);field.toolTip=nil;
   }
 }
 NSString*family=[barcodeFont titleOfSelectedItem];
 if(!fontHex(family))error=@"请选择有效的数字字体。";
 barcodePreview.family=family;barcodePreview.digits=error?nil:correctEAN;barcodePreview.needsDisplay=YES;
 if(!error&&mismatch)error=F(@"预览按 %@ 生成，请核对并修正。",correctEAN);
 barcodeNote.textColor=uiColor(error?@"A74C0D":mint);
 barcodeNote.stringValue=error?:F(@"%@   ·   %.2f × %.2f mm   ·   X %.3f",correctEAN,span+m[2]+m[3],m[0]+m[4]+m[5],barcodePreview->unit);
 newEAN.enabled=!error;editEAN.enabled=!error&&!externalEAN;
 editEAN.toolTip=externalEAN?@"外部原件保留，请插入新条码。":@"读取工具箱生成的条码后更新。";
 if(!error){
   for(int i=0;i<4;i++)[PREF setObject:F(@"%g",d[i]) forKey:(i==1?@"eanPitch":F(@"eanDigit%d",i))];
   [PREF setDouble:barcodePreview->unit forKey:@"eanModule"];[PREF setObject:input forKey:@"eanValue"];[PREF setObject:family forKey:@"eanFont"];
   for(int i=0;i<6;i++)[PREF setObject:F(@"%.3f",m[i]) forKey:F(@"eanSize%d",i)];
 }
 if(status&&mode==6)status.stringValue=layoutError?@"请解锁冲突项或改回有效数值。":error?@"按实际商品编码填写。":centerEAN?@"按黑条和数字整体居中，四边距自动分配。":m[2]<11*barcodePreview->unit-.00001||m[3]<7*barcodePreview->unit-.00001?F(@"左右静区偏小，建议左 ≥ %.2f、右 ≥ %.2f mm。",11*barcodePreview->unit,7*barcodePreview->unit):m[1]<22.85||m[0]-m[1]<1.649?@"条高或护栏延伸偏短，印前请验证可读性。":@"下边距从长条底端起算。印前请试扫实样。";
}
- (void)placeBarcode:(NSButton*)sender{
 [panel makeFirstResponder:nil];[self refreshBarcode:nil];if(!barcodePreview.digits||!newEAN.enabled)return;
 double*m=barcodePreview->mm,*d=barcodePreview->digit;
 [self execute:F(@"CDRBOX1:ean:%@:%@:%.3f:%.3f:%.3f:%.3f:%.3f:%.3f:%@%@",sender==editEAN?@"edit":@"new",correctEAN,m[0],m[1],m[2],m[3],m[4],m[5],fontHex(barcodePreview.family),F(@":%.6f:%.3f:%.3f:%.3f:%.3f%@:%@",barcodePreview->unit,d[0],d[1],d[2],d[3],typeLayout?F(@":%@",typeLayout):@"",centerEAN?@"C":@"A"))];
}
- (BOOL)loadBarcode{
 NSPasteboard*p=[NSPasteboard generalPasteboard];if(p.changeCount==eanChange)return NO;
 NSString*s=[[p stringForType:@"public.utf8-plain-text"]stringByTrimmingCharactersInSet:[NSCharacterSet whitespaceAndNewlineCharacterSet]];
 if(s.length&&[s characterAtIndex:s.length-1]==0)s=[NSString stringWithUTF8String:s.UTF8String];
 if(photoW>0){
   NSData*data=eanImage(p);
   if(!data){if([s hasPrefix:@"DBSCAN:"]){[self message:@"选区已改变，请重新读取。"];return YES;}return NO;}
   NSInteger ticket=pickTicket;double w=photoW,h=photoH;photoW=photoH=0;
   [self message:@"正在测量图片条码…"];
   if(!visionQueue)visionQueue=[NSOperationQueue new];
   [visionQueue addOperationWithBlock:^{@autoreleasepool{
     NSString*result=photoSettings(data,w,h);
     [[NSOperationQueue mainQueue]addOperationWithBlock:^{
       if(self->mode==6&&self->pickTicket==ticket)[self applyEAN:result];
     }];
   }}];return YES;
 }
 // After a successful read leave a script that earlier installations also recognize.
 if([s hasPrefix:@"DB"]||[s hasPrefix:@"EAN13:"]){
   NSString*read=[readJS(resource(@"Engine")) stringByReplacingOccurrencesOfString:@"__TOOL_REQUEST__" withString:@"CDRBOX1:eanread"];
   if([readJS(pathJS()) isEqualToString:read]){
    NSString*compat=[readJS(resource(@"Engine411")) stringByReplacingOccurrencesOfString:@"__TOOL_REQUEST__" withString:@"CDRBOX1:eanread"];
    [compat writeToFile:pathJS() atomically:YES encoding:4 error:NULL];
   }
 }
 return [self applyEAN:s];
}
- (BOOL)applyEAN:(NSString*)s{
 if(!s.length||s.length>700)return NO;
 NSArray*a=[s componentsSeparatedByString:@":"];
 if([s hasPrefix:@"DBIMG:"]&&a.count==4){
   NSString*identifier=a[1];if(!identifier.length||identifier.length>10||strspn(identifier.UTF8String,"0123456789")!=identifier.length)return NO;
   NSInteger ticket=pickTicket;
   [self message:@"正在获取条码图像…"];
   after(.32,^{
     if(self->pickTicket!=ticket||self->mode!=6)return;
     self->eanChange=[NSPasteboard generalPasteboard].changeCount;
     self->photoW=[a[2] doubleValue];self->photoH=[a[3] doubleValue];
     [self execute:F(@"CDRBOX1:eanphoto:%@",identifier)];
     if(self->readingEAN)[self waitEAN:self->pickTicket left:200];
   });return YES;
 }
 if([s hasPrefix:@"DBSCAN:"]){[self showScan:[s substringFromIndex:7]];return YES;}
 if([s hasPrefix:@"DBONLY:"]&&a.count==2){externalEAN=YES;[self showScan:a[1]];[self message:@"只读到号码，尺寸与字体沿用面板值。"];return YES;}
 BOOL ext=[s hasPrefix:@"DBEXT:"];
 BOOL centered=!ext&&a.count>=15&&same(a[a.count-1],@"C");
 if(centered){
   if(eanLocks&60){[self message:@"该条码使用整体居中，请先解锁四边距。"];return YES;}
   NSMutableArray*plain=[NSMutableArray array];for(int i=0;i<a.count-1;i++)[plain addObject:a[i]];a=plain;
 }
 BOOL storedPitch=!ext&&a.count==15&&same(a[14],@"A");
 if(storedPitch){NSMutableArray*values=[NSMutableArray array];for(int i=0;i<14;i++)[values addObject:a[i]];a=values;}
 NSString*layout=nil;
 if((ext&&a.count==16)||(!ext&&a.count==15)){
   layout=a[a.count-1];
   if(layout.length!=91||![layout hasPrefix:@"B"]||strspn(layout.UTF8String,"ABCDEF0123456789")!=91)return NO;
 }
 if(ext?(a.count!=11&&a.count!=15&&a.count!=16):(![s hasPrefix:@"EAN13:"]||(a.count!=9&&a.count!=10&&a.count!=14&&a.count!=15)))return NO;
 if(!same(eanCode(a[1]),a[1]))return NO;
 double unit=a.count>=10?[a[9] doubleValue]:.33;
 if(!(unit>=.08&&unit<=3)){[self message:@"条宽超出支持范围，未改变设置。"];return YES;}
 if(!ext&&!fontDecode(a[8]))return NO;
 if(eanLocks){
   double v[8];for(int i=0;i<6;i++)v[i]=[a[i+2] doubleValue];v[6]=95*unit+v[2]+v[3];v[7]=v[0]+v[4]+v[5];
   for(int i=0;i<8;i++)if((eanLocks&(1u<<i))&&fabs(v[i]-layoutEAN[i])>.0005){[self message:@"读取值与已锁尺寸冲突，请解锁后重读。"];return YES;}
 }
 BOOL measured=ext?a.count>=15:a.count>=14;
 centerEAN=centered;typeLayout=layout;
 if(measured){
   for(int i=0;i<4;i++)digitBox[i].stringValue=a[i+(ext?11:10)];
   if(!ext&&!storedPitch&&!layout&&!centered)digitBox[1].stringValue=@"0";
 }
 externalEAN=ext;barcodePreview->unit=unit;
 [panel makeFirstResponder:nil];[self hideFontList];

 for(int i=0;i<6;i++)sizesEAN[i].stringValue=F(@"%.3f",[a[i+2] doubleValue]);
 [self installEANLayout];numberBox.stringValue=a[1];
 double oldWidth=layoutEAN[6],oldHeight=layoutEAN[7];[self refreshBarcode:nil];
 if(!newEAN.enabled)return YES;
 if(layoutEAN[6]>oldWidth+.0001||layoutEAN[7]>oldHeight+.0001){
   [self message:@"已自动补足白边，条宽和数字尺寸不变。"];return YES;
 }
 if(!measured)[self message:@"未测到数字，字高、字距保留面板值，请核对。"];
 else [self message:F(@"%@ · 字高 %.3f mm · 字距 %@ · 自选字体",ext&&same(a[10],@"IMAGE")?@"图片估算":@"已读取",digitBox[0].doubleValue,digitBox[1].doubleValue>0?F(@"%.3f",digitBox[1].doubleValue):@"自动")];
 return YES;
}
- (void)waitEAN:(NSInteger)t left:(int)n{
 if(t!=pickTicket||(mode!=6&&mode!=20))return;
 if(scanningEAN?[self loadScan]:[self loadBarcode]){scanningEAN=readingEAN=NO;return;}
 if(n<=0){[self message:@"请选中完整条码。手动运行后再点一次。"];return;}
 after(.12,^{[self waitEAN:t left:n-1];});
}
- (void)readBarcode:(id)sender{
 if(busy||setupTask)return;
 if(readingEAN&&[self loadBarcode]){readingEAN=NO;return;}
 eanChange=[NSPasteboard generalPasteboard].changeCount;
 [self execute:@"CDRBOX1:eanread"];
 if(readingEAN)[self waitEAN:pickTicket left:200];
}
