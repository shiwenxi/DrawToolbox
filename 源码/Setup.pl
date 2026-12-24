# CorelDRAW 2025 for Mac. All workspace edits are made on a private copy.
use strict;
use warnings;
use File::Temp qw(tempdir tempfile);
use File::Path qw(make_path);
use File::Basename qw(dirname);
use Fcntl qw(:flock);
use XML::Parser;
use FindBin;
use Cwd qw(getcwd);
use Digest::SHA qw(sha256_hex);
my $year=(!caller && defined $ARGV[2])?$ARGV[2]:'2025';die 'invalid release' unless $year=~/^20[0-9]{2}\z/;
my $main='bc175625-191c-4b95-9053-756e5eee26fe';
my $run='bc087895-f778-aa96-4e31-5de9710278c8';
my $default='3:9';
# CDR Mac uses ctrl for Command and cmd for Control.
sub binding {
 my ($spec)=@_;
 die "invalid shortcut" unless $spec=~/\A([0-9]|1[0-5]):([a-z0-9]|VK_F(?:[1-9]|1[0-9]|20)|[.,=\[\]\\\/-])\z/;
 my ($bits,$key)=($1,$2);
 die "unmodified shortcut" unless $key=~/^VK_F/ || ($bits & 13);
 my $attrs='';
 for my $attr ([2,'shift'],[1,'ctrl'],[4,'alt'],[8,'cmd']){
   $attrs.=' '.$attr->[1].'="true"' if $bits & $attr->[0];
 }
 my $entry=qq{<keySequence itemRef="$run"><key$attrs>$key</key></keySequence>};
 return ($bits,lc($key),$entry);
}
sub readfile {
 my ($path)=@_;
 die "unsafe file" unless -f $path && !-l $path && -s $path < 128*1024*1024;
 open my $fh,'<:raw',$path or die $!;
 local $/; my $v=<$fh>;close $fh or die $!;return $v;
}
sub put {
 my ($path,$data)=@_;
 my ($fh,$tmp)=tempfile('drawbar-XXXXXXXX',DIR=>dirname($path),UNLINK=>1);
 binmode $fh; print $fh $data or die $!;close $fh or die $!;
 die "write check" unless readfile($tmp) eq $data;
 rename($tmp,$path) or die $!;
}
sub capture {
 open my $pipe,'-|',@_ or die $!;
 my $data='';while(read($pipe,my $buf,65536)){ $data.=$buf;die "oversized" if length($data)>32*1024*1024 }
 close $pipe or die "archive read";return $data;
}
sub workspace {
 my ($path)=@_;
 my @names=split /\n/,capture('/usr/bin/unzip','-Z1',$path);
 die "workspace" unless 1==grep {$_ eq 'content/workspace.xml'} @names;
 capture('/usr/bin/unzip','-tqq',$path);
 return capture('/usr/bin/unzip','-p',$path,'content/workspace.xml');
}
# Parse XML for identity, nesting and modifiers. Splice only the target byte range.
sub inspect {
 my ($xml,$spec)=@_;
 my ($bits,$target)=binding($spec//$default);
 die "unsupported XML" if $xml=~/<!DOCTYPE|<!ENTITY/i;
 my (@stack,$app,$tables,$tablesAt,$custom,$table,$count,$end,$seq,$key,@hits,$conflict);
 XML::Parser->new(Handlers=>{
 Start=>sub {
   my ($p,$name,%a)=@_;my $parent=$stack[-1]//'';
   push @stack,$name;
   if($name eq 'applicationInfo' && $parent eq 'uiConfig' && $a{name} eq 'CorelDRAW' && ($year eq '2025' ? $a{version} eq '26' : $a{version}=~/^\d{2}(?:\.\d+)?$/)){++$app}
   if($name eq 'shortcutKeyTables' && $parent eq 'uiConfig'){
     ++$tables;$tablesAt=$p->current_byte;$custom=$a{customized}//'';
   }
   if($name eq 'table' && $parent eq 'shortcutKeyTables'){
     $table=lc($a{tableID}//'');++$count if $table eq $main;
   }
   if(defined $table && $name eq 'keySequence'){
     die "nested" if $seq;
     $seq={start=>$p->current_byte,ref=>lc($a{itemRef}//''),size=>0};
   }
   if(defined $table && $name eq 'key'){
     die "key layout" unless $seq;
     ++$seq->{size};$key={%a,text=>''};
   }
 },
 Char=>sub{ $key->{text}.=$_[1] if $key },
 End=>sub{
   my ($p,$name)=@_;pop @stack;
   if($name eq 'key' && $key){
     my %m=map {$_=>scalar(($key->{$_}//'')=~/^(true|1)$/i)} qw(shift ctrl cmd alt);
     my $value=lc($key->{text});$value=~s/^\s+|\s+$//g;
     $value=~s/^vk_([a-z0-9])$/$1/;
     my $mask=($m{ctrl}?1:0)|($m{shift}?2:0)|($m{alt}?4:0)|($m{cmd}?8:0);
     if($value eq $target && $mask==$bits){
       if($table eq $main && $seq->{ref} eq $run){$seq->{hit}=1}
       else{$conflict=1}
     }
     undef $key;
   }
   if($name eq 'keySequence' && $seq){
     if($seq->{hit}){
       $conflict=1 unless $seq->{size}==1;
       push @hits,[$seq->{start},$p->current_byte+length('</keySequence>')];
     }
     undef $seq;
   }
   if($name eq 'table' && defined $table){
     $end=$p->current_byte if $table eq $main;undef $table;
   }
 }
 })->parse($xml);
 die "unsupported CorelDRAW workspace" unless $app && $app==1 && $tables && $tables==1 && $count && $count==1 &&
   substr($xml,$end,8) eq '</table>' && $custom=~/^(true|false)?$/;
 return ($conflict||@hits>1?2:@hits?1:0,$end,$hits[0],$tablesAt,$custom);
}
sub edit {
 my ($xml,$remove,$spec)=@_;
 $spec//=$default;my (undef,undef,$entry)=binding($spec);
 my ($state,$end,$hit,$start,$custom)=inspect($xml,$spec);
 return ($xml,$state) if $state==2 || ($remove? !$state : $state);
 if($remove){
   substr($xml,$hit->[0],$hit->[1]-$hit->[0],'');
 }else{
   substr($xml,$end,0,$entry);
   if($custom ne 'true'){
     my $len=index($xml,'>',$start)-$start;
     my $tag=substr($xml,$start,$len);
     if($custom eq 'false'){$tag=~s/customized\s*=\s*["']false["']/customized="true"/}
     else{$tag.=' customized="true"'}
     substr($xml,$start,$len,$tag);
   }
 }
 my ($check)=inspect($xml,$spec);die "shortcut verification" unless $check==($remove?0:1);
 return ($xml,$state);
}
sub stopped {
 system('/usr/bin/pgrep','-qx','CorelDRW');
 return $?==256;
}
sub known {
 my ($src,$data)=@_;
 return 1 if $data eq readfile("$src/Legacy.js");
 for my $suffix ('',qw(Ground Board Trace Trace429 Trace428 Trace426 Trace421 Trace420 Type Type416 Type414 411 215Triples 215External 215Outer 215 214 213 212 211 29 28 27 26 24 202)){
   my ($a,$b)=split /__TOOL_REQUEST__/,readfile("$src/Engine$suffix.js"),-1;
   next unless defined $b;
   return 1 if index($data,$a)==0 && substr($data,-length($b)) eq $b &&
     substr($data,length($a),length($data)-length($a)-length($b))=~/^CDRBOX1:[a-zA-Z0-9:.]{1,700}$/;
 }
 return 0;
}
sub setup {
 my ($mode,$home,$src,$spec)=@_;
 $spec//=$default;binding($spec);
 die "mode" unless $mode=~/^(install|repair|restore|probe|bind)$/;
 my $restore=$mode eq 'restore';
 my $base="$home/Library/Application Support";
 my $draw="$base/Corel/CorelDRAW Graphics Suite $year/Draw";
 my $ws="$draw/Workspace/_default.cdws";
 my $js="$draw/Scripts/绘图工具箱.js";
 my $dir="$base/绘图工具箱/Backups/Setup".($year eq "2025"?"":$year);
 my $state="$dir/active";
 return 11 unless -f $ws;
 return 12 if -l $ws || -l "$draw/Workspace" || -l "$draw/Scripts" || -l $js || -l $dir;
 opendir(my $dh,"$draw/Workspace") or die $!;
 my @files=grep {/\.cdws$/i} readdir $dh;closedir $dh;
 return 12 unless @files==1;
 if($mode eq 'probe'){my ($s)=inspect(workspace($ws),$spec);return $s==1?0:$s==2?20:11}
 return 10 unless stopped();
 make_path($dir,{mode=>0700});
 open my $lock,'>>',"$dir/lock" or die $!;
 flock($lock,LOCK_EX|LOCK_NB) or return 15;
 return 14 if $restore && !-e $state;
 my $old=readfile($ws);my $xml=workspace($ws);
 return 15 unless readfile($ws) eq $old;
 my $prior=-e $js?readfile($js):undef;
 return 13 if defined $prior && !known($src,$prior);
 my $record=-e $state?readfile($state):'';
 my ($first,$own,$priorHash,$afterHash,$previous)=split / /,$record;
 $previous//=$default;binding($previous);
 die "state" if $record && $record!~/^copy-[A-Za-z0-9_]+ [01] [a-f0-9]{64} [a-f0-9]{64}(?: [^\s]+)?\z/;
 return 12 if $record && (-l "$dir/$first" || !-d "$dir/$first");
 $spec=$previous if $restore;
 my $switch=$own && $spec ne $previous;
 my ($binding)=inspect($xml,$spec);
 # A declined change cannot remove the last working shortcut or install a script.
 return 20 if $binding==2 && ($mode eq 'bind' || $switch);
 my $candidate=$xml;
 if($switch){
   my ($without,$oldState)=edit($xml,1,$previous);
   return 16 if $oldState==2;
   $candidate=$without;
 }
 my ($changed)=edit($candidate,$restore,$spec);
 my $ownsNow=$binding==0?1:($own && !$switch?1:0);
 if($restore){
   return 16 if $own && $binding==2;
   $changed=$xml unless $own;
   if($own && $binding==1 && sha256_hex($xml) eq $afterHash){
     my $original=workspace("$dir/$first/before.cdws");
     $changed=$original if sha256_hex($original) eq $priorHash && (edit($original,0,$spec))[0] eq $xml;
   }
 }
 my $next=readfile("$src/Engine.js");
 die "template" unless $next=~s/__TOOL_REQUEST__/CDRBOX1:measure:total:wh:8:1:0:C88M7Y0K22/;
 if($restore){
   $next=-e "$dir/$first/absent"?undef:readfile("$dir/$first/before.js");
   die "backup" if defined $next && !known($src,$next);
 }elsif(defined $prior && index($prior,(split /__TOOL_REQUEST__/,readfile("$src/Engine.js"))[0])==0){$next=$prior}
 # A known template may carry a different command after each use.
 my $writeJS=($prior//'') ne ($next//'');
 my $writeWS=$changed ne $xml;
 my $result=$restore?2:$binding==2?20:$writeWS?0:1;
 return $result unless $writeJS || $writeWS || $restore;
 my $bak=tempdir('copy-XXXXXXXX',DIR=>$dir,CLEANUP=>0);
 put("$bak/before.cdws",$old);
 if(defined $prior){put("$bak/before.js",$prior)}else{put("$bak/absent",'1')}
 my $updated;
 if($writeWS){
   my $tmp=tempdir('stage-XXXXXXXX',DIR=>$dir,CLEANUP=>1);
   mkdir "$tmp/content" or die $!;
   put("$tmp/content/workspace.xml",$changed);put("$tmp/work.zip",$old);
   my $cwd=getcwd();chdir $tmp or die $!;
   my $rc=system('/usr/bin/zip','-q','work.zip','content/workspace.xml');
   chdir $cwd or die $!;die "zip" if $rc;
   die "archive verification" if workspace("$tmp/work.zip") ne $changed;
   $updated=readfile("$tmp/work.zip");
 }
 make_path("$draw/Scripts") if defined $next;
 return 10 unless stopped();
 return 15 unless readfile($ws) eq $old && !-l $js &&
    (defined $prior?(-f $js && readfile($js) eq $prior):!-e $js);
 my ($didJS,$didWS);
 eval{
   if($writeJS){if(defined $next){put($js,$next)}else{unlink $js or die $!}$didJS=1}
   if($writeWS){put($ws,$updated);$didWS=1}
   if($restore){unlink $state or die $!}
   else{
     $first//=substr($bak,length($dir)+1);
     put($state,join(' ',$first,$ownsNow,$priorHash//sha256_hex($xml),sha256_hex($changed),$spec));
   }
   1;
 } or do{
   my $err=$@;
   put($ws,$old) if $didWS && readfile($ws) eq $updated;
   if($didJS){if(defined $prior){put($js,$prior)}else{unlink $js or die $!}}
   die $err;
 };
 return $result;
}
unless(caller){
 umask 0077;
 delete @ENV{qw(ZIPOPT UNZIP UNZIPOPT ZIPINFO ZIPINFOOPT)};
 my $status=eval{setup($ARGV[0],$ENV{HOME},$FindBin::Bin,$ARGV[1])};
 if($@){warn $@;exit 19}
 # Reserve generic interpreter failure codes 1 and 2.
 exit ($status==1?31:$status==2?32:$status);
}
1;
