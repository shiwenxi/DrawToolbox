-(void)skinCenter:(id)sender{
 if(mode==11){[self display:previousSkinPage?:1];return;}
 previousSkinPage=mode;[self display:11];
}
-(void)updateWheel:(id)sender{
 wheel.brightnessValue=lightness.doubleValue;wheel.needsDisplay=YES;
 NSString*base=Hex([NSColor colorWithHue:wheel.hue saturation:wheel.saturation brightness:wheel.brightnessValue alpha:1]);
 if([base isEqual:themeSlots[skinID][0]])return;
 NSInteger old=skinID;skinID=1-old;themeSlots[skinID]=makeTheme(base);
 [PREF setObject:base forKey:@"wheel420"];
 [CATransaction begin];[CATransaction setDisableActions:YES];skinTree(shell,old);
 for(int i=0;i<9;i++){nav[i].ink=uiColor(soft);nav[i].needsDisplay=YES;}[CATransaction commit];[self syncBoardSkin];
}
-(void)renderSkins{
 if(skinPage)return;
 skinPage=[[Surface alloc]initWithFrame:RECT(0,H,W,385)];[rootView addSubview:skinPage];
 label(skinPage,@"皮肤中心",RECT(16,10,124,23),16,white,.5);
 key(skinPage,RECT(262,6,73,28),@"返回",nil,self,@selector(skinCenter:),cell,white);
 label(skinPage,@"拖动轮盘选择主色，其他颜色自动搭配并保存。",RECT(16,40,326,20),12,soft,.1);
 wheel=[[ThemeWheel alloc]initWithFrame:RECT(48,64,256,256)];wheel.target=self;wheel.action=@selector(updateWheel:);
 NSColor*c=C(themeSlots[skinID][0]);wheel.hue=c.hueComponent;wheel.saturation=c.saturationComponent;wheel.brightnessValue=c.brightnessComponent;[skinPage addSubview:wheel];
 label(skinPage,@"明度",RECT(33,333,40,20),13,soft,.2);
 lightness=[PanelSlider sliderWithValue:wheel.brightnessValue minValue:.12 maxValue:1 target:self action:@selector(updateWheel:)];lightness.frame=RECT(78,328,238,28);lightness.continuous=YES;[skinPage addSubview:lightness];
}
