// Pyramidekabal: faerrest trekk (A*). args: start antall steg pass(1-3, 9=fritt) maal(0=pyramiden,1=alle kort) maxnoder [sti]
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
typedef uint64_t u64; typedef uint32_t u32;
static u32 rs; static double rnd(){ rs+=0x6D2B79F5u; u32 t=(rs^(rs>>15))*(1u|rs); t=(t+((t^(t>>7))*(61u|t)))^t; return (double)((t^(t>>14)))/4294967296.0; }
static int d[52];
static void deal(u32 seed){ rs=seed; for(int i=0;i<52;i++)d[i]=i; for(int i=51;i>0;i--){int j=(int)(rnd()*(i+1));int t=d[i];d[i]=d[j];d[j]=t;} }
#define HB 23
static u64 *K; static u32 *PA; static unsigned char *G; static u32 *HT;
static u32 *Bk[200]; static int bn[200],bc[200];
static u32 cov[28]; static int V[52];
static u64 pyrM=(1ull<<28)-1; static int goal,maxp; static u32 N,MAXN;
static inline int h(u64 k){ u64 m=k&((1ull<<52)-1); int a=__builtin_popcountll(m&pyrM),kk=0; static int dummy; (void)dummy;
  extern u64 KM; kk=__builtin_popcountll(m&pyrM&KM); int r=kk+(a-kk+1)/2; if(goal){ a=__builtin_popcountll(m);kk=__builtin_popcountll(m&KM); int idx=(k>>52)&31; r=kk+(a-kk+1)/2+(24-idx);} return r; }
u64 KM;
static u32 find(u64 k){ u64 x=k*0x9E3779B97F4A7C15ull; u32 i=x>>(64-HB-1); u32 mask=(1u<<(HB+1))-1; while(HT[i]&&K[HT[i]-1]!=k)i=(i+1)&mask; return i; }
static void push(u64 k,int g,u32 par){ u32 i=find(k); u32 id; if(HT[i]){id=HT[i]-1; if(G[id]<=g)return; G[id]=g;PA[id]=par;} else { if(N>=MAXN)return; id=N++; K[id]=k;G[id]=g;PA[id]=par;HT[i]=id+1; }
  int f=g+h(k); if(f>=200)return; if(bn[f]==bc[f]){bc[f]=bc[f]?bc[f]*2:1024;Bk[f]=realloc(Bk[f],bc[f]*4);} Bk[f][bn[f]++]=id; }
int main(int c,char**v){ u32 s0=strtoul(v[1],0,10),cnt=atoi(v[2]),st=atoi(v[3]); maxp=atoi(v[4]);goal=atoi(v[5]);MAXN=atoi(v[6]);int sti=c>7; if(maxp==9)maxp=8;
  K=malloc(8ull*MAXN);PA=malloc(4ull*MAXN);G=malloc(MAXN);HT=malloc(4ull<<(HB+1));
  for(int r=0,i=0;r<7;r++)for(int q=0;q<=r;q++,i++)cov[i]=r<6?(1u<<(i+r+1))|(1u<<(i+r+2)):0;
  for(u32 q=0;q<cnt;q++){ u32 seed=s0+q*st; deal(seed); KM=0; for(int i=0;i<52;i++){V[i]=d[i]%13+1;if(V[i]==13)KM|=1ull<<i;}
    memset(HT,0,4ull<<(HB+1)); N=0; for(int i=0;i<200;i++)bn[i]=0;
    push((1ull<<52)-1,0,0); int res=-1; u32 end=0;
    for(int f=0;f<200&&res<0;f++){ for(int b=0;b<bn[f];b++){ u32 id=Bk[f][b]; u64 k=K[id]; int g=G[id]; if(g+h(k)!=f)continue; // utdatert
        u64 m=k&((1ull<<52)-1); int idx=(k>>52)&31,p=(k>>57)&7; u64 top=k>>52<<52;
        if(goal?!m:!(m&pyrM)){res=g;end=id;break;}
        int ex[10],n=0; for(int i=0;i<28;i++)if((m>>i&1)&&!(m&cov[i]))ex[n++]=i;
        int forced=0; for(int i=0;i<n;i++)if(V[ex[i]]==13){push(top|(m&~(1ull<<ex[i])),g+1,id);forced=1;break;}
        if(forced)continue;
        u64 w=(m>>28)&((1ull<<idx)-1); int w1=-1,w2=-1; if(w){w1=63-__builtin_clzll(w); u64 y=w&~(1ull<<w1); if(y)w2=63-__builtin_clzll(y);}
        for(int i=0;i<n;i++)for(int j=i+1;j<n;j++)if(V[ex[i]]+V[ex[j]]==13)push(top|(m&~(1ull<<ex[i])&~(1ull<<ex[j])),g+1,id);
        if(w1>=0){ int a=28+w1; if(V[a]==13)push(top|(m&~(1ull<<a)),g+1,id);
          for(int i=0;i<n;i++)if(V[ex[i]]+V[a]==13)push(top|(m&~(1ull<<ex[i])&~(1ull<<a)),g+1,id);
          if(w2>=0&&V[a]+V[28+w2]==13)push(top|(m&~(1ull<<a)&~(1ull<<(28+w2))),g+1,id); }
        // trekk neste kort som er igjen
        int nx=idx; while(nx<24&&!(m>>(28+nx)&1))nx++;
        if(nx<24)push(((u64)p<<57)|((u64)(nx+1)<<52)|m,g+1,id);
        else if(w1>=0&&p+1<maxp)push(((u64)(p+1)<<57)|m,g+1,id);
      } if(N>=MAXN)break; }
    printf("%u %d %u",seed,res,N); if(sti&&res>=0){ static u64 ch[200]; int n=0; u32 id=end; while(1){ch[n++]=K[id]; if(!id)break; id=PA[id];} for(int i=n-1;i>=0;i--)printf(" %llu",(unsigned long long)ch[i]); } printf("\n"); fflush(stdout); }
}
