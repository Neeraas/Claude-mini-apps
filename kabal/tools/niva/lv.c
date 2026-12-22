// Finner korte løsninger på 7-kabal. Kostnad = appens trekk: hvert trekk fra kortstokken, hver snuing av bunken, hvert flytt.
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
typedef uint8_t u8; typedef uint64_t u64; typedef uint32_t u32;
typedef struct { u8 col[7][20]; } dummy;
typedef struct { u8 c[52]; u8 n[7], h[7], f[4], tn, p; u8 pad; } St;   // c: kolonnene etter hverandre, så talonen
#define SU(x) ((x)/13)
#define RK(x) ((x)%13+1)
#define RED(x) (SU(x)==1||SU(x)==2)
static int STEP;
static u64 Z[52][32], ZH[52][32];
static u64 rs=88172645463325252ull; static u64 rnd64(){rs^=rs<<13;rs^=rs>>7;rs^=rs<<17;return rs*2685821657736338717ull;}
typedef struct { u8 t[7][24]; int n[7],h[7],f[4],tn,p; u8 tal[24]; } W;
static void unpack(const St*s,W*w){int k=0;for(int i=0;i<7;i++){w->n[i]=s->n[i];w->h[i]=s->h[i];memcpy(w->t[i],s->c+k,s->n[i]);k+=s->n[i];}for(int i=0;i<4;i++)w->f[i]=s->f[i];w->tn=s->tn;w->p=s->p;memcpy(w->tal,s->c+k,s->tn);}
static void pack(const W*w,St*s){memset(s,0,sizeof*s);int k=0;for(int i=0;i<7;i++){s->n[i]=w->n[i];s->h[i]=w->h[i];memcpy(s->c+k,w->t[i],w->n[i]);k+=w->n[i];}for(int i=0;i<4;i++)s->f[i]=w->f[i];s->tn=w->tn;s->p=w->p;memcpy(s->c+k,w->tal,w->tn);}
static u64 mix(u64 x){x^=x>>33;x*=0xff51afd7ed558ccdull;x^=x>>33;x*=0xc4ceb9fe1a85ec53ull;x^=x>>33;return x;}
static u64 hashW(const W*w){u64 H=0;for(int i=0;i<7;i++){u64 c=w->h[i]+1;for(int j=0;j<w->n[i];j++)c=mix(c*31+w->t[i][j]+7);H+=mix(c);}
  u64 q=w->p+1;for(int j=0;j<w->tn;j++)q=q*67+w->tal[j]+1;return mix(H^mix(q+0x9e3779b97f4a7c15ull));}
static int heur(const W*w){int F=w->f[0]+w->f[1]+w->f[2]+w->f[3],h=52-F;
  for(int i=0;i<7;i++){int mn[4]={99,99,99,99},up=0;for(int j=0;j<w->n[i];j++){int c=w->t[i][j],b=mn[SU(c)]<RK(c);if(b){if(j<w->h[i]||j==w->h[i]&&0)h++;else up=1;}if(RK(c)<mn[SU(c)])mn[SU(c)]=RK(c);}h+=up;}
  h+=(w->tn-w->p+STEP-1)/STEP;return h;}
typedef struct { St s; u32 next; short g; } Nd;
static Nd*N; static u32 nN, CAP;
#define HB 22
static u64*HK; static short*HG; static u32*used; static u32 nUsed;
#define BK 4096
static u32 head[BK]; static int lo;
static int canT(const W*w,int c,int j){if(!w->n[j])return RK(c)==13;int x=w->t[j][w->n[j]-1];return RED(x)!=RED(c)&&RK(x)==RK(c)+1;}
static double WT; static int best;
static void push(W*w,int g){int h=heur(w);if(g+h>=best)return;
  u64 k=hashW(w);u32 i=k&((1u<<HB)-1);while(HK[i]&&HK[i]!=k)i=(i+1)&((1u<<HB)-1);
  if(HK[i]){if(HG[i]<=g)return;}else{HK[i]=k;used[nUsed++]=i;}HG[i]=g;
  if(h==0){best=g;return;}
  if(nN>=CAP)return;
  Nd*n=&N[nN];pack(w,&n->s);n->g=g;int b=(int)((g+WT*h)*8);if(b>=BK)b=BK-1;n->next=head[b];head[b]=nN++;if(b<lo)lo=b;}
static void flip(W*w,int i){if(w->n[i]&&w->h[i]>=w->n[i])w->h[i]=w->n[i]-1;if(!w->n[i])w->h[i]=0;}
static void search(const W*st){for(int i=0;i<BK;i++)head[i]=~0u;lo=BK;nN=0;for(u32 i=0;i<nUsed;i++)HK[used[i]]=0;nUsed=0;W a=*st;push(&a,0);
  while(lo<BK){if(head[lo]==~0u){lo++;continue;}Nd nd=N[head[lo]];head[lo]=nd.next;W w;unpack(&nd.s,&w);int g=nd.g;
    if(g+heur(&w)>=best)continue;
    {u64 k=hashW(&w);u32 i=k&((1u<<HB)-1);while(HK[i]!=k)i=(i+1)&((1u<<HB)-1);if(HG[i]<g)continue;}
    if(nN>=CAP)return;
    // tvungne, trygge flytt opp
    int done=0;for(int i=0;i<7&&!done;i++)if(w.n[i]){int c=w.t[i][w.n[i]-1],s=SU(c),r=RK(c);if(w.f[s]==r-1){int a=RED(c)?0:1,b=RED(c)?3:2;if(r<=2||(w.f[a]>=r-1&&w.f[b]>=r-1)){W v=w;v.n[i]--;v.f[s]++;flip(&v,i);push(&v,g+1);done=1;}}}
    if(done)continue;
    int e1=-1;
    for(int i=0;i<7;i++){if(!w.n[i])continue;int c=w.t[i][w.n[i]-1];if(w.f[SU(c)]==RK(c)-1){W v=w;v.n[i]--;v.f[SU(c)]++;flip(&v,i);push(&v,g+1);}
      for(int x=w.h[i];x<w.n[i];x++){int d=w.t[i][x];if(x>w.h[i]){int u=w.t[i][x-1];if(w.f[SU(u)]!=RK(u)-1)continue;}int em=0;
        for(int j=0;j<7;j++){if(j==i||!canT(&w,d,j))continue;if(!w.n[j]){if(em||x==0)continue;em=1;}
          W v=w;int m=w.n[i]-x;memcpy(v.t[j]+v.n[j],v.t[i]+x,m);v.n[j]+=m;v.n[i]=x;flip(&v,i);push(&v,g+1);}}}
    // talonen
    if(w.tn){char seen[25]={0};int q=w.p,cst=0;for(int pass=0;pass<2;pass++){
        for(;;){if(q>0&&!seen[q]){seen[q]=1;int c=w.tal[q-1];
            W v=w;memmove(v.tal+q-1,v.tal+q,w.tn-q);v.tn--;v.p=q-1;
            if(w.f[SU(c)]==RK(c)-1){W y=v;y.f[SU(c)]++;push(&y,g+cst+1);}
            int em=0;for(int j=0;j<7;j++){if(!canT(&w,c,j))continue;if(!w.n[j]){if(em)continue;em=1;}W y=v;y.t[j][y.n[j]++]=c;push(&y,g+cst+1);}}
          if(q>=w.tn)break;q+=STEP;if(q>w.tn)q=w.tn;cst++;}
        q=0;cst++;}}
    for(int s=0;s<4;s++){int r=w.f[s];if(r<3)continue;int c=s*13+r-1;for(int j=0;j<7;j++)if(w.n[j]&&canT(&w,c,j)){W v=w;v.f[s]--;v.t[j][v.n[j]++]=c;push(&v,g+1);}}
  }}
static u32 ma;static double mul(){ma+=0x6D2B79F5u;u32 a=ma,t=(a^(a>>15))*(1|a);t=(t+(t^(t>>7))*(61|t))^t;return (double)(t^(t>>14))/4294967296.0;}
int main(int c,char**v){STEP=atoi(v[1]);u32 seed0=strtoul(v[2],0,10);int cnt=atoi(v[3]);CAP=atoi(v[4]);int nw=c-5;
  N=malloc(sizeof(Nd)*(size_t)CAP);HK=calloc(1u<<HB,8);HG=calloc(1u<<HB,2);used=malloc(4u<<HB);rs=seed0*2654435761ull+1;
  for(int q=0;q<cnt;q++){u32 seed=(u32)(rnd64()>>32);if(getenv("RAW"))seed=seed0+q;ma=seed;u8 d[52];for(int i=0;i<52;i++)d[i]=i;for(int i=51;i>0;i--){int j=(int)(mul()*(i+1));u8 t=d[i];d[i]=d[j];d[j]=t;}
    W w;memset(&w,0,sizeof w);int k=0;for(int i=0;i<7;i++){w.n[i]=i+1;w.h[i]=i;for(int j=0;j<=i;j++)w.t[i][j]=d[k++];}w.tn=24;for(int i=0;i<24;i++)w.tal[i]=d[51-i];
    best=9999;int lb=heur(&w);printf("%u %d",seed,lb);int full=0;for(int i=0;i<nw;i++){WT=atof(v[5+i]);search(&w);full=nN<CAP;printf(" %d",best);if(full){break;}}printf(" %s\n",full?"X":"-");fflush(stdout);}
}
