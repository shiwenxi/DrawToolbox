// Read only font bytes from ZIP, never extract archive paths or run packaged files.
struct archive;struct archive_entry;
extern struct archive *archive_read_new(void);
extern int archive_read_support_format_zip(struct archive*);
extern int archive_read_open_filename(struct archive*,const char*,size_t);
extern int archive_read_next_header(struct archive*,struct archive_entry**);
extern const char*archive_entry_pathname(struct archive_entry*);
extern int64_t archive_entry_size(struct archive_entry*);
extern ssize_t archive_read_data(struct archive*,void*,size_t);
extern int archive_read_free(struct archive*);
static NSArray*mkFontFiles(NSURL*u){
 NSMutableArray*out=[NSMutableArray array];
 const NSUInteger limit=64*1024*1024;
 NSNumber*size=nil;[u getResourceValue:&size forKey:NSURLFileSizeKey error:nil];
 if(!size||size.unsignedLongLongValue>256*1024*1024)return out;
 if(![u.pathExtension.lowercaseString isEqual:@"zip"]){
  if(size.unsignedLongLongValue<=limit){
   NSData*d=[NSData dataWithContentsOfURL:u];if(d.length)[out addObject:d];
  }
  return out;
 }
 struct archive*a=archive_read_new();if(!a)return out;
 archive_read_support_format_zip(a);
 if(!archive_read_open_filename(a,u.fileSystemRepresentation,65536)){
  NSUInteger total=0;struct archive_entry*e;
  for(int i=0;i<512&&out.count<32;i++){
   int status=archive_read_next_header(a,&e);if(status!=0&&status!=-20)break;
   const char*path=archive_entry_pathname(e);if(!path||strstr(path,"__MACOSX/"))continue;
   const char*ext=strrchr(path,'.');if(!ext||(strcasecmp(ext,".ttf")&&strcasecmp(ext,".otf")))continue;
   int64_t n=archive_entry_size(e);if(n<12||n>limit||total+n>128*1024*1024)continue;
   total+=n;
   NSMutableData*d=[NSMutableData dataWithLength:n];char end;
   if(archive_read_data(a,d.mutableBytes,n)==n&&archive_read_data(a,&end,1)==0)[out addObject:d];
  }
 }
 archive_read_free(a);return out;
}
static NSFont*mkFontFace(NSData*d){
 if(d.length<12||(memcmp(d.bytes,"OTTO",4)&&memcmp(d.bytes,"\0\1\0\0",4)&&memcmp(d.bytes,"true",4)))return nil;
 CGDataProviderRef p=CGDataProviderCreateWithCFData((__bridge CFDataRef)d);
 CGFontRef face=p?CGFontCreateWithDataProvider(p):NULL;if(p)CGDataProviderRelease(p);
 if(!face)return nil;
 NSFont*f=CFBridgingRelease(CTFontCreateWithGraphicsFont(face,26,NULL,NULL));CGFontRelease(face);
 return f.fontName.length?f:nil;
}
