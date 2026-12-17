// Dimensions in mm: long, short, left, right, top, bottom, width, height, black span.
// Horizontal constraints keep the module pitch until margins and width fix it.
static BOOL fitHorizontal(double*x,const double*base,unsigned fixed){
 BOOL l=fixed&4,r=fixed&8,w=fixed&64;
 double span=base[8],space=x[6]-span;
 if(w){
   if(l&&r)span=x[6]-x[2]-x[3];
   else if(l)x[3]=space-x[2];
   else if(r)x[2]=space-x[3];
   else{
     x[2]=cap((space+base[2]-base[3])/2,fmax(2,space-200),fmin(200,space));
     x[3]=space-x[2];
   }
 }
 x[8]=span;
 if(!w)x[6]=span+x[2]+x[3];
 return x[2]>=fmin(2,span*6/95)-.001&&x[3]>=-.000001&&x[2]<=200.000001&&x[3]<=200.000001&&span>=7.6&&span<=285;
}
// Solve small linear systems with hard locks first. Try the previous values,
// guard extension and valid limits in preference order.
typedef struct {double a[5],rhs;} EANRule;
static BOOL verticalCandidate(EANRule*r,int n,int at,int depth,EANRule*chosen,double*out,double reserve){
 if(depth<5){
   for(int i=at;i<=n-(5-depth);i++){
     chosen[depth]=r[i];
     if(verticalCandidate(r,n,i+1,depth+1,chosen,out,reserve))return YES;
   }
   return NO;
 }
 EANRule m[5];memcpy(m,chosen,sizeof m);
 for(int k=0;k<5;k++){
   int pivot=k;while(pivot<5&&fabs(m[pivot].a[k])<1e-9)pivot++;
   if(pivot==5)return NO;
   EANRule z=m[k];m[k]=m[pivot];m[pivot]=z;
   double den=m[k].a[k];for(int j=k;j<5;j++)m[k].a[j]/=den;m[k].rhs/=den;
   for(int i=0;i<5;i++)if(i!=k){
     double f=m[i].a[k];for(int j=k;j<5;j++)m[i].a[j]-=f*m[k].a[j];m[i].rhs-=f*m[k].rhs;
   }
 }
 double h=m[0].rhs,s=m[1].rhs,t=m[2].rhs,b=m[3].rhs;
 if(h<s-1e-6||h>200.000001||s<.999999||t<-.000001||b<-.000001||t>200.000001||b>200.000001||h+b<s+reserve-1e-6)return NO;
 for(int i=0;i<5;i++)out[i]=m[i].rhs;
 return YES;
}
static BOOL fitVertical(double*x,const double*base,unsigned fixed,double reserve,int edit,unsigned automatic){
 int idx[]={0,1,4,5,7};
 {
   EANRule rules[18],hard[5];int n=0,k=0;
   hard[k++]=(EANRule){{1,0,1,1,-1},0};
   EANRule req[5];int count=0;
   for(int j=0;j<5;j++){
     EANRule e={{0},base[idx[j]]};e.a[j]=1;
     if(fixed&(1u<<idx[j])){e.rhs=x[idx[j]];req[count++]=e;}
   }
   // Redundant locks are validated against the result below.
   for(int j=0;j<count&&k<5;j++){
     EANRule test[5];memcpy(test,hard,k*sizeof(EANRule));test[k]=req[j];int rank=0;
     for(int col=0;col<5&&rank<=k;col++){
       int p=rank;while(p<=k&&fabs(test[p].a[col])<1e-8)p++;if(p>k)continue;
       EANRule tmp=test[rank];test[rank]=test[p];test[p]=tmp;
       for(int q=rank+1;q<=k;q++){double f=test[q].a[col]/test[rank].a[col];for(int z=col;z<5;z++)test[q].a[z]-=f*test[rank].a[z];}rank++;
     }
     if(rank>k)hard[k++]=req[j];
   }
   EANRule gap={{1,-1,0,0,0},base[0]-base[1]};
   BOOL resize=(fixed&128)&&(edit==4||edit==5)&&!(fixed&3);
   int prefs[]={0,1,2,3,4};
   if(automatic&179){
     // Keep manual values first. A short bar normally follows the guard extension.
     if(automatic&2)rules[n++]=gap;
     if((automatic&48)==48&&!(automatic&128))
       rules[n++]=(EANRule){{0,0,1,-1,0},base[4]-base[5]};
     for(int pass=0;pass<2;pass++)for(int j=0;j<5;j++){
       if((fixed&(1u<<idx[j]))||!!(automatic&(1u<<idx[j]))!=pass)continue;
       EANRule e={{0},base[idx[j]]};e.a[j]=1;rules[n++]=e;
     }
   }else{
   if(resize){prefs[0]=edit==4?3:2;prefs[1]=0;prefs[2]=1;prefs[3]=edit==4?2:3;rules[n++]=gap;}
   for(int j=0;j<5;j++){
     int i=prefs[j];if(fixed&(1u<<idx[i]))continue;
     EANRule e={{0},base[idx[i]]};e.a[i]=1;rules[n++]=e;
     if(j==0&&!resize&&edit!=0&&edit!=1)rules[n++]=gap;
   }
   }
   rules[n++]=(EANRule){{0,0,1,0,0},0};rules[n++]=(EANRule){{0,0,0,1,0},0};
   rules[n++]=(EANRule){{1,-1,0,1,0},reserve};rules[n++]=(EANRule){{1,-1,0,0,0},0};
   rules[n++]=(EANRule){{0,1,0,0,0},1};rules[n++]=(EANRule){{1,0,0,0,0},200};
   rules[n++]=(EANRule){{0,0,1,0,0},200};rules[n++]=(EANRule){{0,0,0,1,0},200};
   double v[5];
   if(!verticalCandidate(rules,n,0,k,hard,v,reserve))return NO;
   BOOL ok=YES;for(int j=0;j<5;j++)if((fixed&(1u<<idx[j]))&&fabs(v[j]-x[idx[j]])>.00101)ok=NO;
   if(ok){for(int j=0;j<5;j++)x[idx[j]]=v[j];return YES;}
 }
 return NO;
}
