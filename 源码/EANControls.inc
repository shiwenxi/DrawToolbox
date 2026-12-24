- (NSTextField*)eanField:(int)i{return i==6?frameWidth:i==7?frameHeight:sizesEAN[i];}
- (void)paintEANLocks{
 for(int i=0;i<8;i++){
   BOOL locked=(eanLocks&(1u<<i))!=0;
   NSButton*b=lockEAN[i];b.image=[NSImage imageWithSystemSymbolName:locked?@"lock.fill":@"lock.open" accessibilityDescription:locked?@"解锁":@"锁定"];
   b.contentTintColor=uiColor(locked?mint:soft);b.toolTip=locked?@"已锁定，点击解锁":@"点击固定此数值";
   BOOL automatic=(eanAuto&(1u<<i))||(centerEAN&&i>=2&&i<=5);
   paint(autoEAN[i],@"A",automatic?mint:cell,automatic?@"FFFFFF":soft,11);
   autoEAN[i].toolTip=automatic?@"关闭自动，显示当前数值":@"自动计算这一项";
   [self eanField:i].editable=!locked&&!automatic;
   [self eanField:i].textColor=uiColor(automatic?mint:white);
   if(centerEAN&&i>=2&&i<=5)b.toolTip=@"关闭整体居中后可锁定边距";
 }
 paint(centerKey,centerEAN?@"✓ 整体居中":@"整体居中",centerEAN?mint:cell,centerEAN?@"FFFFFF":white,12);
 barcodePreview->centered=centerEAN;
}
- (void)toggleCenterEAN:(id)sender{
 [panel makeFirstResponder:nil];
 if(!centerEAN&&(eanLocks&60)){[self message:@"请先解锁左右上下边距，再开启整体居中。"];return;}
 centerEAN=!centerEAN;lastSize=-1;
 [self paintEANLocks];[self refreshBarcode:nil];
}
- (void)buildEANLocks{
 centerKey=key(barcodePage,RECT(144,8,92,26),@"整体居中",nil,self,@selector(toggleCenterEAN:),cell,white);
 centerKey.toolTip=@"按黑条和数字的实际外框居中，关闭后恢复手动边距。";
 for(int i=0;i<8;i++){
   int col=i<2?i:i<6?i-2:i-4;
   autoEAN[i]=key(barcodePage,RECT(16+82*col+32,i>=2&&i<=5?421:343,19,19),@"A",nil,self,@selector(autoSize:),cell,soft);
   autoEAN[i].tag=i;
   lockEAN[i]=key(barcodePage,RECT(16+82*col+51,i>=2&&i<=5?420:342,23,22),@"",@"lock.open",self,@selector(lockSize:),bg,soft);
   lockEAN[i].tag=i;
 }
 [self paintEANLocks];
}
- (void)autoSize:(NSButton*)b{
 [panel makeFirstResponder:nil];
 if(centerEAN&&b.tag>=2&&b.tag<=5){[self message:@"整体居中时四边距自动分配，请先关闭居中。"];return;}
 unsigned bit=1u<<b.tag;
 if(pendingSize==b.tag){pendingSize=-1;layoutError=nil;}
 lastSize=-1;eanLocks&=~bit;eanAuto^=bit;
 [self paintEANLocks];[self refreshBarcode:nil];
 if(!layoutError)[self message:F(@"%@ · %g mm",eanAuto&bit?@"自动计算":@"手动调整",layoutEAN[b.tag])];
}
- (void)lockSize:(NSButton*)b{
 [panel makeFirstResponder:nil];
 if(centerEAN&&b.tag>=2&&b.tag<=5){[self message:@"请先关闭整体居中，再锁定边距。"];return;}
 if(pendingSize>=0&&!(eanLocks&(1u<<b.tag))){[self message:@"先修正当前输入，或解锁冲突项。"];return;}
 lastSize=-1;eanAuto&=~(1u<<b.tag);eanLocks^=1u<<b.tag;[self paintEANLocks];
 [self refreshBarcode:nil];
}
- (void)installEANLayout{
 double*m=barcodePreview->mm;
 for(int i=0;i<6;i++)layoutEAN[i]=m[i]=[sizesEAN[i].stringValue doubleValue];
 layoutEAN[8]=barcodePreview->unit*95;
 layoutEAN[6]=layoutEAN[8]+m[2]+m[3];layoutEAN[7]=m[0]+m[4]+m[5];
 frameWidth.stringValue=F(@"%g",layoutEAN[6]);frameHeight.stringValue=F(@"%g",layoutEAN[7]);
 lastSize=pendingSize=-1;layoutError=nil;[self paintEANLocks];
}
- (BOOL)solveEAN:(int)edit{
 if(lastSize!=edit||edit<0){memcpy(originalEAN,layoutEAN,sizeof layoutEAN);lastSize=edit;}
 double x[9];memcpy(x,originalEAN,sizeof x);unsigned fixed=eanLocks;
 if(edit==7&&!(eanLocks&48)&&!(eanAuto&3))fixed|=3;
 if((edit==0||edit==1)&&!(eanLocks&128))fixed|=3&~eanAuto;
 if(edit>=0){
   NSString*s=[[[self eanField:edit]stringValue]stringByReplacingOccurrencesOfString:@"," withString:@"."];
   char*end=NULL;double v=strtod(s.UTF8String,&end);
   if(!s.length||*end||strspn(s.UTF8String,"0123456789.")!=s.length||!isfinite(v)||v<(edit<2?1:0)||v>(edit<6?200:700)){
     layoutError=@"请填写有效的毫米数，条高 1–200，边距 0–200。";return NO;
   }
   x[edit]=round(v*1000)/1000;fixed|=1u<<edit;
 }
 unsigned autoMask=eanAuto|(centerEAN?60:0);
 unsigned horizontal=fixed;
 if((autoMask&12)&&!(autoMask&64))horizontal|=64;
 if((horizontal&64)&&(autoMask&12)==4)horizontal|=8;
 if((horizontal&64)&&(autoMask&12)==8)horizontal|=4;
 double before[9];memcpy(before,x,sizeof x);
 if(!fitHorizontal(x,originalEAN,horizontal)){
   memcpy(x,before,sizeof x);
   if(!fitHorizontal(x,originalEAN,fixed)){
   layoutError=@"横向冲突，请检查总宽、左右边距。";return NO;
   }
 }
 if(!fitVertical(x,originalEAN,fixed,barcodePreview->digit[0]+barcodePreview->digit[2],edit,autoMask)){
   layoutError=@"纵向冲突，请检查总高、条高和上下边距。";return NO;
 }
 for(int i=0;i<8;i++){
   x[i]=round(x[i]*1000)/1000;
   if((eanLocks&(1u<<i))&&fabs(layoutEAN[i]-x[i])>.0001){layoutError=@"已锁定的数值不能联动，请先解锁。";return NO;}
 }
 if(!(fixed&128))x[7]=x[0]+x[4]+x[5];
 else if(!(fixed&32))x[5]=x[7]-x[0]-x[4];
 else if(!(fixed&16))x[4]=x[7]-x[0]-x[5];
 if(!(fixed&64))x[6]=x[2]+x[3]+x[8];
 else if(!(fixed&8))x[3]=round((x[6]-x[8]-x[2])*1000)/1000;
 else if(!(fixed&4))x[2]=round((x[6]-x[8]-x[3])*1000)/1000;
 for(int i=0;i<8;i++)if(i!=edit)[self eanField:i].stringValue=F(@"%g",x[i]);
 memcpy(layoutEAN,x,sizeof x);memcpy(barcodePreview->mm,x,6*sizeof(double));barcodePreview->unit=x[8]/95;
 layoutError=nil;pendingSize=-1;return YES;
}
