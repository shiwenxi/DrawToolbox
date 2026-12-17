// Build shim for an arm64 macOS host without the Xcode SDK.
// These declarations reference the system frameworks dynamically. Xcode builds use Cocoa.h.
typedef signed long NSInteger;
typedef unsigned long NSUInteger;
typedef double CGFloat;
typedef _Bool BOOL;
#define YES ((BOOL)1)
#define NO ((BOOL)0)
#define nil ((id)0)
#define NULL ((void*)0)
typedef struct { CGFloat x,y; } NSPoint;
typedef struct { CGFloat width,height; } NSSize;
typedef struct { NSPoint origin; NSSize size; } NSRect;
#define NSMakeRect(x,y,w,h) ((NSRect){{x,y},{w,h}})
#define NSMakePoint(x,y) ((NSPoint){x,y})
typedef unsigned short unichar;
typedef unsigned long NSWindowCollectionBehavior;
typedef double NSTimeInterval;
@class NSString, NSArray, NSDictionary, NSColor, NSWindow, NSView, NSTimer, NSFont, NSScreen, CALayer, NSMenu, NSMenuItem, NSImage, NSURL, NSData, NSError, NSURLResponse, NSButton, NSNotification, NSRunningApplication, NSCharacterSet, NSColorSpace, NSBundle, NSAppearance, NSBezierPath, NSEvent, NSFileManager;
@protocol NSApplicationDelegate @end
@protocol NSFastEnumeration @end
__attribute__((objc_root_class))
@interface NSObject { Class isa; }
+ (instancetype)alloc;
+ (instancetype)new;
- (instancetype)init;
- (id)copy;
+ (Class)class;
- (BOOL)isKindOfClass:(Class)cls;
- (NSString*)description;
@end
@interface NSString : NSObject
+ (instancetype)stringWithFormat:(NSString*)format,...;
+ (instancetype)stringWithUTF8String:(const char*)s;
@property(readonly) NSUInteger length;
@property(readonly) const char *UTF8String;
@property(readonly) double doubleValue;
@property(readonly) NSInteger integerValue;
@property(readonly) NSString *uppercaseString;
@property(readonly) NSString *stringByExpandingTildeInPath;
- (NSString*)substringFromIndex:(NSUInteger)n;
- (unichar)characterAtIndex:(NSUInteger)n;
- (BOOL)isEqualToString:(NSString*)other;
- (BOOL)hasPrefix:(NSString*)prefix;
- (NSString*)stringByTrimmingCharactersInSet:(NSCharacterSet*)set;
- (NSString*)stringByAppendingPathComponent:(NSString*)path;
- (NSString*)stringByReplacingOccurrencesOfString:(NSString*)a withString:(NSString*)b;
- (void)drawAtPoint:(NSPoint)p withAttributes:(NSDictionary*)attrs;
- (NSSize)sizeWithAttributes:(NSDictionary*)attrs;
- (BOOL)writeToURL:(NSURL*)url atomically:(BOOL)a encoding:(NSUInteger)e error:(NSError**)err;
@end
@interface NSCharacterSet : NSObject
+ (instancetype)whitespaceAndNewlineCharacterSet;
@end
@interface NSArray<__covariant ObjectType> : NSObject <NSFastEnumeration>
+ (instancetype)arrayWithObjects:(const id[])values count:(NSUInteger)n;
@property(readonly) NSUInteger count;
- (ObjectType)objectAtIndexedSubscript:(NSUInteger)idx;
- (BOOL)containsObject:(id)obj;
@end
@interface NSMutableArray<ObjectType> : NSArray<ObjectType>
+ (instancetype)array;
- (void)addObject:(ObjectType)o;
- (void)removeObjectAtIndex:(NSUInteger)n;
@end
@interface NSDictionary<KeyType,ObjectType> : NSObject
+ (instancetype)dictionaryWithObjects:(const id[])objects forKeys:(const id[])keys count:(NSUInteger)n;
- (ObjectType)objectForKeyedSubscript:(KeyType)key;
@end
@interface NSUserDefaults : NSObject
+ (instancetype)standardUserDefaults;
- (void)setObject:(id)obj forKey:(NSString*)key;
- (void)setDouble:(double)v forKey:(NSString*)key;
- (id)objectForKey:(NSString*)key;
- (double)doubleForKey:(NSString*)key;
- (NSString*)stringForKey:(NSString*)key;
- (void)removeObjectForKey:(NSString*)key;
@end
@interface NSBundle : NSObject
+ (instancetype)mainBundle;
- (NSString*)pathForResource:(NSString*)n ofType:(NSString*)t;
@end
@interface NSData : NSObject
@property(readonly) NSUInteger length;
+ (instancetype)dataWithContentsOfFile:(NSString*)p;
- (BOOL)isEqualToData:(NSData*)d;
- (BOOL)writeToFile:(NSString*)p atomically:(BOOL)a;
@end
@interface NSFileManager:NSObject
+ (instancetype)defaultManager;
- (BOOL)createDirectoryAtPath:(NSString*)p withIntermediateDirectories:(BOOL)i attributes:(NSDictionary*)a error:(NSError**)e;
- (BOOL)fileExistsAtPath:(NSString*)p;
- (BOOL)copyItemAtPath:(NSString*)p toPath:(NSString*)to error:(NSError**)e;
@end
@interface NSURL:NSObject
+ (instancetype)URLWithString:(NSString*)s;
+ (instancetype)fileURLWithPath:(NSString*)s;
@end
@interface NSError:NSObject @end
@interface NSTimer:NSObject
+ (instancetype)scheduledTimerWithTimeInterval:(double)t repeats:(BOOL)r block:(void(^)(NSTimer*))b;
- (void)invalidate;
@end
@interface NSPasteboard:NSObject
+ (instancetype)generalPasteboard;
@property(readonly) NSInteger changeCount;
- (NSInteger)clearContents;
- (BOOL)setString:(NSString*)s forType:(NSString*)t;
- (NSString*)stringForType:(NSString*)t;
@end
@interface NSApplication:NSObject
+ (instancetype)sharedApplication;
@property(weak) id delegate;
@property(strong) NSMenu *mainMenu;
@property(strong) NSAppearance *appearance;
- (BOOL)setActivationPolicy:(NSInteger)p;
- (void)activateIgnoringOtherApps:(BOOL)b;
- (void)run;
- (void)terminate:(id)sender;
@end
@interface NSNotification:NSObject @end
@interface NSAppearance:NSObject
+ (instancetype)appearanceNamed:(NSString*)s;
@end
@interface NSRunningApplication:NSObject
@property(readonly) NSString *bundleIdentifier;
+ (instancetype)currentApplication;
@end
@interface NSWorkspace:NSObject
+ (instancetype)sharedWorkspace;
@property(readonly) NSRunningApplication *frontmostApplication;
- (BOOL)openURL:(NSURL*)url;
@end
@interface NSMenu:NSObject
- (instancetype)initWithTitle:(NSString*)t;
- (void)addItem:(NSMenuItem*)item;
- (NSMenuItem*)addItemWithTitle:(NSString*)s action:(SEL)a keyEquivalent:(NSString*)key;
@end
@interface NSMenuItem:NSObject
@property(strong) NSMenu *submenu;
@property(weak) id target;
@end
@interface NSColor:NSObject
+ (instancetype)colorWithSRGBRed:(CGFloat)r green:(CGFloat)g blue:(CGFloat)b alpha:(CGFloat)a;
+ (instancetype)clearColor;
- (void)setFill;
- (void)setStroke;
- (NSColor*)colorUsingColorSpace:(NSColorSpace*)space;
@property(readonly) CGFloat redComponent,greenComponent,blueComponent;
@property(readonly) const void *CGColor;
@end
@interface NSColorSpace:NSObject
+ (instancetype)sRGBColorSpace;
@end
@interface NSColorSampler:NSObject
- (void)showSamplerWithSelectionHandler:(void(^)(NSColor*))h;
@end
@interface NSColorPanel:NSObject
+ (instancetype)sharedColorPanel;
@property(strong) NSColor *color;
@property BOOL showsAlpha,continuous;
- (void)setTarget:(id)t;
- (void)setAction:(SEL)s;
- (void)orderFront:(id)sender;
- (void)setLevel:(NSInteger)level;
@end
@interface NSFont:NSObject
+ (instancetype)systemFontOfSize:(CGFloat)s weight:(CGFloat)w;
+ (instancetype)monospacedSystemFontOfSize:(CGFloat)s weight:(CGFloat)w;
@end
@interface CALayer:NSObject
@property const void *backgroundColor,*borderColor;
@property CGFloat cornerRadius,borderWidth;
@property BOOL masksToBounds;
@end
@interface NSView:NSObject
- (instancetype)initWithFrame:(NSRect)f;
@property NSRect frame;
@property(readonly) NSRect bounds;
@property BOOL wantsLayer,needsDisplay;
@property(getter=isHidden) BOOL hidden;
@property(copy) NSString *toolTip;
@property(readonly) CALayer *layer;
@property(readonly) NSWindow *window;
@property(readonly) NSArray<NSView*>*subviews;
- (void)addSubview:(NSView*)v;
- (void)removeFromSuperview;
- (void)drawRect:(NSRect)r;
- (void)mouseDown:(NSEvent*)e;
- (void)setAccessibilityLabel:(NSString*)s;
@end
@interface NSWindow:NSObject
- (instancetype)initWithContentRect:(NSRect)r styleMask:(NSUInteger)s backing:(NSUInteger)b defer:(BOOL)d;
@property(strong) NSView *contentView;
@property(copy) NSString *title;
@property NSInteger level;
@property NSUInteger collectionBehavior;
@property BOOL opaque,hasShadow,hidesOnDeactivate,movableByWindowBackground;
@property(strong) NSColor *backgroundColor;
@property(readonly) NSRect frame;
@property(readonly) NSScreen *screen;
- (void)setReleasedWhenClosed:(BOOL)b;
- (void)setFrame:(NSRect)r display:(BOOL)d;
- (void)setFrameOrigin:(NSPoint)p;
- (void)makeKeyAndOrderFront:(id)sender;
- (void)orderFrontRegardless;
- (void)orderOut:(id)sender;
- (void)performWindowDragWithEvent:(NSEvent*)e;
- (BOOL)makeFirstResponder:(id)obj;
@end
@interface NSPanel:NSWindow
@property BOOL floatingPanel,becomesKeyOnlyIfNeeded;
@end
@interface NSScreen:NSObject
+ (instancetype)mainScreen;
@property(readonly) NSRect frame,visibleFrame;
+ (NSArray<NSScreen*>*)screens;
@end
@interface NSControl:NSView
@property(copy) NSString *stringValue;
@property NSInteger tag,alignment;
@property(strong) NSFont *font;
@property(weak) id target;
@property SEL action;
@property(getter=isEnabled) BOOL enabled;
@end
@interface NSTextField:NSControl
+ (instancetype)labelWithString:(NSString*)s;
@property(strong) NSColor *textColor,*backgroundColor;
@property BOOL bezeled,drawsBackground,selectable,bordered;
@property(getter=isEditable) BOOL editable;
@property(copy) NSString *placeholderString;
@end
@interface NSButton:NSControl
+ (instancetype)buttonWithTitle:(NSString*)t target:(id)target action:(SEL)a;
@property(copy) NSString *title;
@property BOOL bordered;
@property(strong) NSColor *contentTintColor;
@property(strong) NSImage *image;
@property NSInteger imagePosition;
@end
@interface NSImage:NSObject
+ (instancetype)imageWithSystemSymbolName:(NSString*)name accessibilityDescription:(NSString*)s;
@end
@interface NSPopUpButton:NSButton
- (instancetype)initWithFrame:(NSRect)f pullsDown:(BOOL)b;
- (void)addItemsWithTitles:(NSArray*)items;
- (void)selectItemAtIndex:(NSInteger)i;
@property(readonly) NSInteger indexOfSelectedItem;
@end
@interface NSBezierPath:NSObject
+ (instancetype)bezierPath;
+ (instancetype)bezierPathWithRoundedRect:(NSRect)r xRadius:(CGFloat)x yRadius:(CGFloat)y;
@property CGFloat lineWidth;
- (void)moveToPoint:(NSPoint)p;
- (void)lineToPoint:(NSPoint)p;
- (void)stroke;
- (void)fill;
@end
@interface NSSavePanel:NSPanel
+ (instancetype)savePanel;
@property(copy) NSString *nameFieldStringValue;
@property(readonly) NSURL *URL;
- (NSInteger)runModal;
@end
@interface NSRunningApplication (CDR)
@property(readonly) int processIdentifier;
+ (NSArray<NSRunningApplication*>*)runningApplicationsWithBundleIdentifier:(NSString*)b;
- (BOOL)activateWithOptions:(NSUInteger)o;
@end
@interface NSString (CDR)
+ (instancetype)stringWithContentsOfFile:(NSString*)p encoding:(NSUInteger)enc error:(NSError**)err;
- (BOOL)writeToFile:(NSString*)p atomically:(BOOL)a encoding:(NSUInteger)enc error:(NSError**)err;
@end
@interface NSNumber:NSObject
@property(readonly) BOOL boolValue;
+ (instancetype)numberWithBool:(BOOL)b;
@end
@interface NSDate:NSObject
+ (instancetype)date;
@property(readonly) double timeIntervalSince1970;
@end
@interface NSURL (CDR)
@property(readonly) NSString *path;
@end
@class NSAttributedString;
@interface NSButton (CDR)
@property(strong) NSAttributedString *attributedTitle;
@end
@interface NSAttributedString:NSObject
- (instancetype)initWithString:(NSString*)str attributes:(NSDictionary*)attrs;
@end
@interface NSAlert:NSObject
@property(copy) NSString *messageText,*informativeText;
- (NSButton*)addButtonWithTitle:(NSString*)t;
- (NSInteger)runModal;
@end
typedef void* CGEventRef;
extern _Bool CGPreflightPostEventAccess(void);
extern _Bool CGRequestPostEventAccess(void);
extern void CGEventPostToPid(int,CGEventRef);
extern void CFRelease(const void*);
@interface NSString(Extra)
- (NSArray*)componentsSeparatedByString:(NSString*)s;
- (BOOL)hasSuffix:(NSString*)s;
@end
extern CGEventRef CGEventCreateKeyboardEvent(void*,unsigned short,_Bool);
extern void CGEventSetFlags(CGEventRef,unsigned long long);
@interface NSColorPanel(Front)
- (void)makeKeyAndOrderFront:(id)sender;
@end
@interface NSUserDefaults(Migration)
- (NSDictionary*)persistentDomainForName:(NSString*)name;
@end
@interface NSBundle(ToolboxLocation)
- (NSString*)bundlePath;
@end
@interface NSWorkspace(ToolboxLocation)
- (BOOL)selectFile:(NSString*)path inFileViewerRootedAtPath:(NSString*)root;
@end
@interface NSColorSpace(PlateProof)
- (instancetype)initWithICCProfileData:(NSData*)d;
+ (NSColorSpace*)genericCMYKColorSpace;
@property(readonly) NSInteger numberOfColorComponents;
@property(readonly) NSString *localizedName;
@end
@interface NSColor(PlateProof)
+ (instancetype)colorWithColorSpace:(NSColorSpace*)s components:(const CGFloat*)c count:(NSInteger)n;
- (void)getComponents:(CGFloat*)components;
@end
@interface NSColorPanel(PlatePanel)
- (void)setMode:(NSInteger)mode;
@end

@protocol NSDraggingSource @end
@class NSDraggingSession;
typedef NSUInteger NSDragOperation;
typedef NSInteger NSDraggingContext;
enum {NSDragOperationCopy=1,NSDragOperationLink=2,NSDragOperationGeneric=4};
@interface NSBundle (AppURL)
- (NSURL*)bundleURL;
@end
@interface NSWorkspace (AppIcon)
- (NSImage*)iconForFile:(NSString*)path;
@end
@interface NSImage (AppIcon)
- (void)drawInRect:(NSRect)rect;
@end
@interface NSDraggingItem:NSObject
- (instancetype)initWithPasteboardWriter:(id)writer;
- (void)setDraggingFrame:(NSRect)frame contents:(id)contents;
@end
@interface NSView (ToolDrag)
- (NSDraggingSession*)beginDraggingSessionWithItems:(NSArray*)items event:(NSEvent*)event source:(id)source;
@end
@interface NSTask:NSObject
@property(copy) NSURL *executableURL;
@property(copy) NSArray *arguments;
@property(readonly,getter=isRunning) BOOL running;
@property(readonly) int terminationStatus;
- (BOOL)launchAndReturnError:(NSError**)error;
@end
@interface NSEvent:NSObject
@property(readonly) unsigned short keyCode;
@property(readonly) NSUInteger modifierFlags;
- (BOOL)isARepeat;
+ (id)addLocalMonitorForEventsMatchingMask:(NSUInteger)mask handler:(NSEvent*(^)(NSEvent*))handler;
+ (void)removeMonitor:(id)token;
@end
@interface NSWindow(Recorder)
- (BOOL)isKeyWindow;
@end
@interface NSFontManager:NSObject
+ (instancetype)sharedFontManager;
- (NSArray*)availableFontFamilies;
@end
@interface NSFont(Barcode)
+ (instancetype)fontWithName:(NSString*)name size:(CGFloat)size;
@end
@interface NSTextField(Barcode)
- (void)textDidChange:(NSNotification*)note;
- (BOOL)sendAction:(SEL)action to:(id)target;
@end
@interface NSPopUpButton(Barcode)
- (void)selectItemWithTitle:(NSString*)title;
- (NSString*)titleOfSelectedItem;
@end
@interface NSString(Barcode)
+ (instancetype)stringWithCharacters:(const unichar*)chars length:(NSUInteger)len;
@end
@interface NSOperationQueue:NSObject
+ (instancetype)mainQueue;
- (void)addOperationWithBlock:(void(^)(void))block;
@end
@interface NSPasteboard(Artwork)
- (NSData*)dataForType:(NSString*)type;
@end
@interface NSImage(Artwork)
- (instancetype)initWithData:(NSData*)d;
- (instancetype)initWithSize:(NSSize)s;
- (NSSize)size;
- (void)lockFocus;
- (void)unlockFocus;
- (NSData*)TIFFRepresentation;
@end
@interface VNDetectBarcodesRequest:NSObject
- (NSArray*)results;
- (void)setUsesCPUOnly:(BOOL)b;
@end
@interface VNRecognizeTextRequest:NSObject
- (NSArray*)results;
- (void)setUsesCPUOnly:(BOOL)b;
- (void)setRecognitionLevel:(NSInteger)level;
- (void)setUsesLanguageCorrection:(BOOL)b;
- (void)setRecognitionLanguages:(NSArray*)a;
@end
@interface VNImageRequestHandler:NSObject
- (instancetype)initWithData:(NSData*)d options:(NSDictionary*)opts;
- (BOOL)performRequests:(NSArray*)a error:(NSError**)err;
@end
@interface VNBarcodeObservation:NSObject
- (NSString*)payloadStringValue;
@end
@interface VNRecognizedTextObservation:NSObject
- (NSArray*)topCandidates:(NSUInteger)n;
- (NSRect)boundingBox;
@end
@interface VNRecognizedText:NSObject
- (NSString*)string;
@end

typedef void *CGContextRef;
@interface NSGraphicsContext:NSObject
+ (instancetype)currentContext;
- (CGContextRef)CGContext;
@end
extern void CGContextSaveGState(CGContextRef);
extern void CGContextRestoreGState(CGContextRef);
extern void CGContextScaleCTM(CGContextRef,double,double);
extern void CGContextTranslateCTM(CGContextRef,double,double);
