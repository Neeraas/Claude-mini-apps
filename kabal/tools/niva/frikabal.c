// Frikabal: finner korte loesninger med straalesoek. En flytting av en hel rekke er ett trekk. args: start antall steg bredde [sti]
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
typedef uint32_t u32; typedef uint64_t u64;
static u32 rs; static double rnd(){ rs+=0x6D2B79F5u; u32 t=(rs^(rs>>15))*(1u|rs); t=(t+((t^(t>>7))*(61u|t)))^t; return (double)((t^(t>>14)))/4294967296.0; }
static int d[52];
static void deal(u32 seed){ rs=seed; for(int i=0;i<52;i++)d[i]=i; for(int i=51;i>0;i--){int j=(int)(rnd()*(i+1));int t=d[i];d[i]=d[j];d[j]=t;} }
typedef struct{ signed char c[8][20]; signed char n[8],f[4],cell[4]; } St;           // cell -1 = ledig
typedef struct{ int par; unsigned char a,b,k; } Lk;
#define R(x) ((x)%13+1)
#define S(x) ((x)/13)
#define RED(x) (S(x)==1||S(x)==2)
static inline int fits(int c,int on){return R(on)==R(c)+1&&RED(on)!=RED(c);}
static u64 Z[52][64];
static u64 hsh(const St*s){ u64 h=0; for(int i=0;i<8;i++){ // kolonnerekkefolge spiller ingen rolle
   u64 q=1469598103934665603ull; for(int j=0;j<s->n[i];j++)q=(q^(s->c[i][j]+1))*1099511628211ull; q^=q>>29; h+=q*0x9E3779B97F4A7C15ull; }
  for(int i=0;i<4;i++)if(s->cell[i]>=0)h+=Z[s->cell[i]][0]; for(int i=0;i<4;i++)h+=Z[i][1+s->f[i]]; return h; }
static int eval(const St*s,u32 r){ int fo=0,e=0,cl=0,em=0; for(int i=0;i<4;i++){fo+=s->f[i];if(s->cell[i]>=0)cl++;}
  for(int i=0;i<8;i++){ int n=s->n[i]; if(!n){em++;continue;} int mn[4]={99,99,99,99},low=99; 
    for(int j=0;j<n;j++){ int c=s->c[i][j]; int run=j&&fits(c,s->c[i][j-1]); int bl=0; for(int k=0;k<4;k++)if(mn[k]<99){int need=mn[k]; /* dypere kort som trengs foer */ if(k==S(c)?need<R(c):need+1<R(c)-1)bl=1;} if(bl&&!run)e+=1; if(R(c)<mn[S(c)])mn[S(c)]=R(c); if(R(c)<low)low=R(c);} }
  return (52-fo)*10+e*13+cl*4-em*5+(r%3); }
#define MW 6000
static St *A,*B; static Lk *L[200]; static int nA,nB; static int *ev; static u64 *HS; static u32 *ord; static St *C; static Lk *CL; static int nC; static int MC; static int W;
static u64 *seen; static u32 seenM;
static int dup(u64 h){ if(!h)h=1; u32 i=h&seenM; while(seen[i]){if(seen[i]==h)return 1;i=(i+1)&seenM;} seen[i]=h; return 0; }
static int *EV; static int ce(const void*a,const void*b){return EV[*(u32*)a]-EV[*(u32*)b];}
static u32 xr=88172645; static u32 xs(){xr^=xr<<13;xr^=xr>>17;xr^=xr<<5;return xr;}
static void add(const St*t,int par,int a,int b,int k){ if(nC>=MC)return; u64 h=hsh(t); if(dup(h))return; C[nC]=*t; CL[nC].par=par;CL[nC].a=a;CL[nC].b=b;CL[nC].k=k; EV[nC]=eval(t,xs()); nC++; }
int main(int c,char**v){ u32 s0=strtoul(v[1],0,10),cnt=atoi(v[2]),st=atoi(v[3]); W=atoi(v[4]); int sti=c>5; 
  for(int i=0;i<52;i++)for(int j=0;j<64;j++)Z[i][j]=((u64)xs()<<32)^xs()^((u64)xs()<<17);
  MC=W*40; A=malloc(sizeof(St)*W);C=malloc(sizeof(St)*MC);CL=malloc(sizeof(Lk)*MC);EV=malloc(4*MC);ord=malloc(4*MC); for(int i=0;i<200;i++)L[i]=malloc(sizeof(Lk)*W);
  seenM=(1u<<24)-1; while(seenM/2>(u32)W*3000)seenM>>=1; seen=malloc(8ull*(seenM+1));
  for(u32 q=0;q<cnt;q++){ u32 seed=s0+q*st; deal(seed); memset(seen,0,8ull*(seenM+1)); St s; memset(&s,0,sizeof s); memset(s.cell,-1,4); for(int i=0;i<52;i++){s.c[i%8][s.n[i%8]++]=d[i];}
    A[0]=s;nA=1; int res=-1,win=0,dep;
    for(dep=0;dep<150&&nA&&res<0;dep++){ nC=0;
      for(int i=0;i<nA&&res<0;i++){ St*a=&A[i]; int fc=0,ec=0; for(int k=0;k<4;k++)if(a->cell[k]<0)fc++; for(int k=0;k<8;k++)if(!a->n[k])ec++;
        #define FND(card) (a->f[S(card)]==R(card)-1)
        for(int k=0;k<8;k++)if(a->n[k]){ int x=a->c[k][a->n[k]-1]; if(FND(x)){ St t=*a; t.n[k]--; t.c[k][t.n[k]]=0; t.f[S(x)]++; add(&t,i,k,20,1);} 
          int run=1; while(run<a->n[k]&&fits(a->c[k][a->n[k]-run],a->c[k][a->n[k]-run-1]))run++;
          int e1=0; for(int j=0;j<8;j++)if(j!=k){ if(a->n[j]){ int on=a->c[j][a->n[j]-1]; int cap=(fc+1)<<ec; for(int m=1;m<=run&&m<=cap;m++)if(fits(a->c[k][a->n[k]-m],on)&&a->n[j]+m<20){ St t=*a; for(int z=0;z<m;z++)t.c[j][t.n[j]+z]=a->c[k][a->n[k]-m+z]; t.n[j]+=m; t.n[k]-=m; add(&t,i,k,j,m);} }
              else if(!e1&&a->n[k]>1){ e1=1; int cap=(fc+1)<<(ec-1); for(int m=1;m<=run&&m<=cap&&m<a->n[k];m++){ St t=*a; for(int z=0;z<m;z++)t.c[j][z]=a->c[k][a->n[k]-m+z]; t.n[j]=m; t.n[k]-=m; add(&t,i,k,j,m);} } }
          if(fc){ int z=0; while(a->cell[z]>=0)z++; St t=*a; t.n[k]--; t.cell[z]=x; add(&t,i,k,10+z,1);} }
        for(int z=0;z<4;z++)if(a->cell[z]>=0){ int x=a->cell[z]; if(FND(x)){St t=*a;t.cell[z]=-1;t.f[S(x)]++;add(&t,i,10+z,20,1);} int e1=0;
          for(int j=0;j<8;j++)if(a->n[j]?fits(x,a->c[j][a->n[j]-1])&&a->n[j]<19:!e1){ if(!a->n[j])e1=1; St t=*a;t.cell[z]=-1;t.c[j][t.n[j]++]=x;add(&t,i,10+z,j,1);} } }
      for(int i=0;i<nC;i++){ord[i]=i; if(C[i].f[0]+C[i].f[1]+C[i].f[2]+C[i].f[3]==52&&res<0){res=dep+1;win=i;} }
      if(res>=0){ L[dep][0]=CL[win]; win=0; break; }
      if(nC>W){qsort(ord,nC,4,ce);} nA=nC<W?nC:W; for(int i=0;i<nA;i++){A[i]=C[ord[i]];L[dep][i]=CL[ord[i]];} }
    printf("%u %d",seed,res); if(sti&&res>=0){ Lk p[200]; int i=win; for(int k=dep;k>=0;k--){p[k]=L[k][i];i=p[k].par;} for(int k=0;k<=dep;k++)printf(" %d,%d,%d",p[k].a,p[k].b,p[k].k);} printf("\n"); fflush(stdout); } }
