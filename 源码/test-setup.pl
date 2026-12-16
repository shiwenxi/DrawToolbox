use strict;
use warnings;
use Test::More;
use FindBin;
use File::Temp qw(tempdir);
use File::Path qw(make_path);
use Cwd qw(getcwd);
require "$FindBin::Bin/Setup.pl";
# Always work under a disposable home, even when a real workspace is supplied.
my $home=tempdir('Toolbox-XXXXXXXX',TMPDIR=>1,CLEANUP=>1);
my $draw="$home/Library/Application Support/Corel/CorelDRAW Graphics Suite 2025/Draw";
make_path("$draw/Workspace","$draw/Scripts","$home/content");
my $ws="$draw/Workspace/_default.cdws";
my $js="$draw/Scripts/绘图工具箱.js";
my $base='<uiConfig><applicationInfo version="26" name="CorelDRAW"/><item guidRef="bc087895-f778-aa96-4e31-5de9710278c8"/><shortcutKeyTables customized="true"><table tableID="bc175625-191c-4b95-9053-756e5eee26fe"><keySequence itemRef="custom"><key cmd="true">9</key></keySequence></table></shortcutKeyTables></uiConfig>';
if(@ARGV){$base=workspace($ARGV[0]);($base)=edit($base,1)}
sub fixture{
 put("$home/content/workspace.xml",$_[0]);
 put("$home/content/private.bin","OTHER\x00DATA");
 my $cwd=getcwd();chdir $home or die $!;
 system('/usr/bin/zip','-q','sample.zip','content/workspace.xml','content/private.bin')==0 or die;
 chdir $cwd or die;put($ws,readfile("$home/sample.zip"));
}
my $running=0;
{no warnings qw(redefine once);*main::stopped=sub{!$running}}
sub go{setup($_[0],$home,$FindBin::Bin)}
is(go('install'),11,'missing workspace');
fixture($base);
my $before=readfile($ws);
$running=1;is(go('install'),10,'running Corel refused');$running=0;
put($js,"custom");is(go('install'),13,'unknown script protected');is(readfile($js),'custom','script intact');unlink $js;
put("$draw/Workspace/other.cdws",$before);
is(go('install'),12,'multiple workspaces refused');unlink "$draw/Workspace/other.cdws";
is(readfile($ws),$before,'refusals preserve archive');
is(go('install'),0,'installed');
is(go('probe'),0,'shortcut ready');
ok(known($FindBin::Bin,readfile($js)),'script valid');
is(capture('/usr/bin/unzip','-p',$ws,'content/private.bin'),"OTHER\x00DATA",'other payload intact');
my $bound=readfile($ws);my $xml=workspace($ws);
is(go('repair'),1,'repair idempotent');is(readfile($ws),$bound,'no duplicate');
unlink $js;is(go('repair'),1,'missing script repaired');ok(-f $js,'script restored');
is(go('restore'),2,'restore');is(workspace($ws),$base,'original XML byte equivalent');ok(!-e $js,'new script removed');
is(go('restore'),14,'repeat restore safe');
put($ws,$bound);is(go('install'),1,'reuse preexisting binding');
is(go('restore'),2,'restore with prior binding');is(readfile($ws),$bound,'existing binding untouched');
my $other=$xml;$other=~s/itemRef="bc087895-f778-aa96-4e31-5de9710278c8"/itemRef="other"/g;
fixture($other);my $conflict=readfile($ws);
is(go('install'),20,'conflict manual');is(readfile($ws),$conflict,'occupied key untouched');ok(-f $js,'manual available');
is(go('restore'),2,'remove manual install');
my $cmd=$other;$cmd=~s/shift="true" ctrl="true">9/shift="true" cmd="true">9/g;
is((inspect($cmd,'10:9'))[0],2,'control-shift conflict');
is((inspect($cmd,'3:9'))[0],0,'Command and Control are distinct in CDR');
sub custom{setup($_[0],$home,$FindBin::Bin,$_[1])}
my $free='7:k';
my $factoryKeys=$base;
my (undef,$insertAt)=inspect($factoryKeys);
substr($factoryKeys,$insertAt,0,'<keySequence itemRef="other"><key alt="true" ctrl="true" shift="true">x</key></keySequence>');
is((inspect($factoryKeys,'7:x'))[0],2,'occupied entry in shortcut table');
fixture($factoryKeys);
is(go('install'),0,'start from default key');
my $active="$home/Library/Application Support/绘图工具箱/Backups/Setup/active";
my $v302=readfile($active);$v302=~s/ 3:9$//;put($active,$v302);
my $saved=readfile($ws);
is(custom('bind','7:x'),20,'reject conflict before removal');
is(readfile($ws),$saved,'old shortcut intact');is(readfile($active),$v302,'rollback record intact');
is(custom('bind',$free),0,'migrate 3.0.2 owner and rebind');
is(custom('probe',$free),0,'custom probe');
is(go('probe'),11,'default no longer assigned');
is(custom('repair',$free),1,'repair uses selected key');
is(custom('install',$free),1,'reinstall uses selected key');
is(custom('bind','0:VK_F19'),0,'bare function key');
is(custom('probe',$free),11,'previous custom binding removed');
is(custom('probe','0:VK_F19'),0,'F19 verified');
is(custom('restore','0:VK_F19'),2,'restore after multiple changes');
is(workspace($ws),$factoryKeys,'unrelated keys preserved');
fixture($base);
is(custom('install',$free),0,'fresh custom install');
fixture($base);is(custom('repair',$free),0,'repair missing custom binding');
is(custom('probe',$free),0,'repaired shortcut active');
is(go('restore'),2,'restore obtains active key from record');
fixture($xml);
is(custom('bind',$free),0,'new binding alongside preexisting user binding');
is(go('probe'),0,'unowned key preserved');
is(custom('restore',$free),2,'remove new binding only');
is(workspace($ws),$xml,'original user key retained');
for my $bad ('0:b','1:VK_F22','1:9</key>','16:a','2:z','7:'){
 ok(!eval{custom('bind',$bad);1},'unsupported key refused');
}

fixture($base);put($js,readfile("$FindBin::Bin/Legacy.js"));
is(go('install'),0,'upgrade known script');
my $later=$xml;$later=~s{</table>}{<keySequence itemRef="later"><key>q</key></keySequence></table>};
$later=~s{</uiConfig>}{<layout name="changed"/></uiConfig>};
fixture($later);
is(go('restore'),2,'selective restore');
is(workspace($ws),(edit($later,1))[0],'later customizations preserved');
is(readfile($js),readfile("$FindBin::Bin/Legacy.js"),'previous script restored');
fixture($base);is(go('install'),0,'reinstall');fixture($other);is(go('restore'),16,'changed binding protected');
my $fresh=$base;$fresh=~s{<item guidRef="[^"]+"[ ]*/>}{}g;
is((inspect((edit($fresh,0))[0]))[0],1,"unopened Scripts menu");
my $factory=$base;$factory=~s/shortcutKeyTables customized="true"/shortcutKeyTables customized="false"/;
is((inspect((edit($factory,0))[0]))[0],1,'factory shortcut table enabled');
my $foreign=$base;$foreign=~s/version="26"/version="27"/;
ok(!eval{inspect($foreign);1},'wrong CDR version rejected');
my $entity='<!DOCTYPE uiConfig>'. $base;
ok(!eval{inspect($entity);1},'untrusted declarations rejected');
put($ws,'broken');ok(!eval{go('install');1},'invalid zip rejected');is(readfile($ws),'broken','invalid file untouched');
done_testing();
