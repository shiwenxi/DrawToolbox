- (void)hideFontList{
 fontList.hidden=YES;fontSearch.stringValue=@"";
}
- (void)searchFont:(id)sender{
 NSString*q=fontQuery(fontSearch.stringValue);
 if(!q.length){fontList.hidden=YES;return;}
 int count=0;
 for(int pass=0;pass<2;pass++)for(int i=0;i<fontFamilies.count&&count<6;i++){
   NSString*s=fontQuery(fontFamilies[i]);
   if([s hasPrefix:q]!=(pass==0)||!strstr(s.UTF8String,q.UTF8String))continue;
   NSButton*k=fontMatches[count++];
   k.hidden=NO;k.enabled=YES;k.tag=i;paint(k,fontFamilies[i],cell,white,13);
 }
 if(!count){NSButton*k=fontMatches[count++];k.hidden=NO;k.enabled=NO;paint(k,@"没有匹配字体，请修改搜索词",cell,soft,12);}
 for(int i=count;i<6;i++)fontMatches[i].hidden=YES;
 fontList.frame=RECT(16,280,320,count*30+8);fontList.hidden=NO;
 [self layoutTools];
}
- (void)chooseFont:(NSButton*)sender{
 [panel makeFirstResponder:nil];[barcodeFont selectItemWithTitle:fontFamilies[sender.tag]];
 [self hideFontList];[self refreshBarcode:nil];
}
- (void)buildSearch{
 fontList=[[Surface alloc]initWithFrame:RECT(16,320,320,188)];[barcodePage addSubview:fontList];
 tone(fontList,@"EFF8F2",8);fontList.layer.borderWidth=1;fontList.layer.borderColor=C(mint).CGColor;
 for(int i=0;i<6;i++)fontMatches[i]=key(fontList,RECT(5,4+i*30,310,28),@"",nil,self,@selector(chooseFont:),cell,white);
 [self hideFontList];
}
- (void)showScan:(NSString*)value{
 if(same(value,@"MULTI")){[self message:@"发现多个有效条码，请只选一个。"];return;}
 if(!value||!same(eanCode(value),value)){[self message:@"未识别出有效 EAN-13，请选清晰完整的单个条码。"];return;}
 [panel makeFirstResponder:nil];[self hideFontList];numberBox.stringValue=value;[self refreshBarcode:nil];
 [self message:F(@"已识别 %@，请核对原码。",value)];
}
- (BOOL)loadScan{
 NSPasteboard*p=[NSPasteboard generalPasteboard];if(p.changeCount==eanChange)return NO;
 if(mode==20){
  NSData*pic=eanImage(p);
  if(pic){[self processQR:pic text:nil];return YES;}
  if([[p stringForType:@"public.utf8-plain-text"] hasPrefix:@"DBSCAN:"]){[self studioNote:@"请选中完整二维码图形"];return YES;}
  return NO;
 }
 NSString*text=[p stringForType:@"public.utf8-plain-text"];
 if([text hasPrefix:@"DBSCAN:"]){
   NSString*raw=[text substringFromIndex:7];
   [self showScan:[raw hasPrefix:@"MULTI"]?@"MULTI":eanClean(raw)];return YES;
 }
 NSData*image=eanImage(p);
 if(!image)return NO;
 NSInteger ticket=pickTicket;
 [self message:@"正在本机识别条码与图片文字…"];
 if(!visionQueue)visionQueue=[NSOperationQueue new];
 [visionQueue addOperationWithBlock:^{@autoreleasepool{
   NSString*code=scanImage(image);
   [[NSOperationQueue mainQueue]addOperationWithBlock:^{
     if(self->mode==6&&ticket==self->pickTicket)[self showScan:code];
   }];
 }}];
 return YES;
}
- (void)scanBarcode:(id)sender{
 if(busy||setupTask)return;
 if(scanningEAN&&[self loadScan]){scanningEAN=NO;return;}
 [panel makeFirstResponder:nil];[self hideFontList];
 eanChange=[NSPasteboard generalPasteboard].changeCount;
 [self execute:@"CDRBOX1:eanscan"];
 if(scanningEAN)[self waitEAN:pickTicket left:48];
}
