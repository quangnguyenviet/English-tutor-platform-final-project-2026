import random, statistics as st
K=32; R=[800,1000,1200,1400,1600,1800]
def E(rs,rq): return 1/(1+10**((rq-rs)/400))
def run(true, n, seed, mode):
    rnd=random.Random(seed); s=1000; hist=[]
    for _ in range(n):
        if mode=="random": rq=rnd.choice(R)
        else: rq=min(R,key=lambda r:abs(r-s))  # chọn câu gần Elo hiện tại nhất
        ok = rnd.random()<E(true,rq)
        ch=round(K*((1.0 if ok else 0.0)-E(s,rq)))  # như EloCalculator
        s=max(0,s+ch); hist.append(s)
    return hist
for mode in ("random","adaptive"):
  print("MODE",mode)
  for true in (800,1200,1600):
    H=[run(true,60,i,mode) for i in range(2000)]
    row=[]
    for n in (10,20,30,40,60):
        v=[h[n-1] for h in H]; row.append(f"n={n}: {st.mean(v):.0f}±{st.pstdev(v):.0f}")
    # số câu trung bình để vào ±100 quanh true
    def first(h):
        for i,x in enumerate(h):
            if abs(x-true)<=100: return i+1
        return None
    f=[first(h) for h in H]; fo=[x for x in f if x]
    print(true,"|"," ; ".join(row),"| câu đầu tiên vào ±100: TB",round(st.mean(fo),1),"median",st.median(fo),"đạt",len(fo)/len(f))
