// Uforsiktig spiller: velger tilfeldig blant alle trekk et menneske naturlig gjør (opp på fargebunkene, flytt en hel åpen rekke, kort fra bunken ned, trekk fra bunken).
// For hver utdeling: hvor ofte vinner den? En utdeling som nesten alltid vinnes slik, tåler at spilleren velger «feil».
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
typedef struct{int t[7][24],tn[7],up[7];int st[24],sn,w[24],wn;int f[4];}G;
static uint64_t rs;static inline uint32_t rnd(void){rs^=rs<<13;rs^=rs>>7;rs^=rs<<17;return (uint32_t)(rs>>11);}
#define SU(c) ((c)/13)
#define RK(c) ((c)%13+1)
#define RED(c) (SU(c)==1||SU(c)==2)
static int canT(G*g,int c,int j){if(!g->tn[j])return RK(c)==13;int t=g->t[j][g->tn[j]-1];return RED(t)!=RED(c)&&RK(c)==RK(t)-1;}
static int canF(G*g,int c){return g->f[SU(c)]==RK(c)-1;}
static void deal(G*g,const unsigned char*d){int k=0;memset(g,0,sizeof *g);for(int i=0;i<7;i++){for(int j=0;j<=i;j++)g->t[i][j]=d[k++];g->tn[i]=i+1;g->up[i]=i;}for(;k<52;k++)g->st[g->sn++]=d[k];}
// returnerer antall trekk ved seier, ellers 0
static int play(const unsigned char*d,int draw){
  G g;deal(&g,d);int moves=0,idle=0;   // idle: trekk fra bunken siden sist noe annet ble gjort
  for(int step=0;step<3000;step++){
    if(g.f[0]+g.f[1]+g.f[2]+g.f[3]==52)return moves;
    int mv[64][3],n=0;
    for(int i=0;i<7;i++)if(g.tn[i]){
      int top=g.t[i][g.tn[i]-1];
      if(canF(&g,top)){mv[n][0]=0;mv[n][1]=i;n++;}
      int x=g.up[i],c=g.t[i][x];                       // hele den åpne rekken
      if(!(x==0&&RK(c)==13))for(int j=0;j<7;j++)if(j!=i&&canT(&g,c,j)){if(!g.tn[j]&&x==0)continue;mv[n][0]=1;mv[n][1]=i;mv[n][2]=j;n++;}
    }
    if(g.wn){int c=g.w[g.wn-1];if(canF(&g,c)){mv[n][0]=2;n++;}for(int j=0;j<7;j++)if(canT(&g,c,j)){mv[n][0]=3;mv[n][2]=j;n++;}}
    int total=g.sn+g.wn,candraw=total>0&&idle<=total/draw+2;
    if(candraw){mv[n][0]=4;n++;}
    if(!n)return 0;
    int*m=mv[rnd()%n];moves++;
    if(m[0]==4){idle++;if(!g.sn){for(int k=0;k<g.wn;k++)g.st[k]=g.w[g.wn-1-k];g.sn=g.wn;g.wn=0;}else for(int k=0;k<draw&&g.sn;k++)g.w[g.wn++]=g.st[--g.sn];continue;}
    idle=0;
    if(m[0]==0){int i=m[1];g.f[SU(g.t[i][--g.tn[i]])]++;if(g.tn[i]&&g.up[i]>=g.tn[i])g.up[i]=g.tn[i]-1;if(!g.tn[i])g.up[i]=0;}
    else if(m[0]==1){int i=m[1],j=m[2],x=g.up[i],k=g.tn[i]-x;memcpy(g.t[j]+g.tn[j],g.t[i]+x,k*sizeof(int));if(!g.tn[j])g.up[j]=0;g.tn[j]+=k;g.tn[i]=x;g.up[i]=x?x-1:0;}
    else if(m[0]==2){g.f[SU(g.w[--g.wn])]++;}
    else{int j=m[2];if(!g.tn[j])g.up[j]=0;g.t[j][g.tn[j]++]=g.w[--g.wn];}
  }
  return 0;
}
int main(int argc,char**argv){
  int draw=atoi(argv[1]),N=atoi(argv[2]);unsigned char b[56];rs=88172645463325252ULL;
  while(fread(b,1,56,stdin)==56){uint32_t seed;memcpy(&seed,b,4);int w=0,best=0;
    for(int k=0;k<N;k++){int r=play(b+4,draw);if(r){w++;if(!best||r<best)best=r;}}
    printf("%u %d %d\n",seed,w,best);}
  return 0;}
