@interface ResizeGrip:NSView
@property NSInteger axes;
@property(copy)void(^resize)(NSRect,NSInteger);
@end
@implementation ResizeGrip
-(BOOL)acceptsFirstMouse:(NSEvent*)event{return YES;}
-(void)resetCursorRects{
 NSCursor*c=_axes==2||_axes==8?NSCursor.resizeUpDownCursor:(_axes==3||_axes==6)?NSCursor.crosshairCursor:NSCursor.resizeLeftRightCursor;
 [self addCursorRect:self.bounds cursor:c];
}
-(void)drawRect:(NSRect)rect{
 if(_axes!=3&&_axes!=6)return;
 [uiColor(soft)setStroke];NSBezierPath*p=[NSBezierPath bezierPath];p.lineWidth=1.45;
 for(int j=0;j<3;j++){[p moveToPoint:NSMakePoint(_axes==6?16-j*4:7+j*4,5)];[p lineToPoint:NSMakePoint(_axes==6?6:17,15-j*4)];}
 [p stroke];
}
-(void)mouseDown:(NSEvent*)e{
 if(e.clickCount>1){_resize(self.window.frame,0);return;}
 NSPoint start=NSEvent.mouseLocation;NSRect base=self.window.frame;
 for(;;){
  NSEvent*next=[self.window nextEventMatchingMask:NSEventMaskLeftMouseDragged|NSEventMaskLeftMouseUp];
  if(!next)break;
  NSPoint now=NSEvent.mouseLocation;
  CGFloat dx=now.x-start.x,dy=start.y-now.y;
  NSRect r=base;
  if(_axes&1)r.size.width+=dx;
  if(_axes&2)r.size.height+=dy;
  if(_axes&4)r.size.width-=dx;
  if(_axes&8)r.size.height-=dy;
  _resize(r,_axes);
  if(next.type==NSEventTypeLeftMouseUp)break;
 }
}
@end
