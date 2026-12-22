// 힘과 입질 시간은 놀이용 수치다. 같은 종에서도 길이에 따라 저항이 달라진다.
(() => {
  const strength={songsari:.12,pirami:.32,minnow:.38,mikkuraji:.48,swiri:.57,bungeo:.62,catfish:.84,goldcarp:.92};
  function fight({id,cm},gold=false,easy=false){
    const [lo,hi]=LIFE_DATA.FISH[id].cm;
    const power=strength[id]+.22*((cm-lo)/(hi-lo)-.5);
    const period=2.18-.23*power,run=.48+.34*power;
    let tension=.08,progress=0,slack=0,time=0;
    const bite=2.36-.92*power+(gold?.75:0)+(easy?.43:0);
    function step(dt,held){
      time+=dt;
      const phase=(time+period-.99)%period,burst=phase<run;
      const warn=phase>period-.32&&power>.38;
      const drag=burst?power:0;
      const load=held?.055+.19*power+drag*1.55:-1.42+.62*drag;
      tension=Math.max(.04,tension+dt*load*(held&&(easy||gold)?.85:1));
      slack=held?0:slack+dt;
      progress=Math.max(0,progress+dt*(held?(.47-.20*power)*(1-.75*drag):-.08*drag));
      const result=tension>=1?'snap':slack>(easy?2.65:2.2)?'loose':progress>=1?'caught':null;
      return {result,tension,progress,warn,burst,slack};
    }
    return {power,bite,step};
  }
  PLAY.fight=fight;
})();
