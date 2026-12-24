import { CHARACTER_DEFINITIONS, type CharacterDefinition } from './characters';

export type BattleFighter = CharacterDefinition & { def: number; atk: number };
export type BattleState = { player: BattleFighter[]; enemy: BattleFighter[]; log: string[]; bannedNextRound: number[]; graveyard: BattleFighter[]; lastKiller: Map<BattleFighter,BattleFighter> };
type Side = 'player' | 'enemy';
const original = new Map(CHARACTER_DEFINITIONS.map(character => [character.id, character]));
const clone = (c: CharacterDefinition): BattleFighter => ({ ...c, types:[...c.types] });
const randomItem = <T,>(items:T[]) => items[Math.floor(Math.random()*items.length)];
const roundStat = (current:number, amount:'HALF'|'ONE'|'NONE', buff:boolean) => Math.max(0,current+(buff?(amount==='HALF'?Math.trunc(current*.5):amount==='ONE'?1:0):-(amount==='HALF'?Math.trunc(current*.5):amount==='ONE'?1:0)));

export function createBattleState(player:CharacterDefinition[],enemy:CharacterDefinition[]):BattleState{return{player:player.map(clone),enemy:enemy.map(clone),log:[],bannedNextRound:[],graveyard:[],lastKiller:new Map()};}

export function runPreBattle(state:BattleState):void {
  for(const side of ['player','enemy'] as Side[]){let i=0;while(i<state[side].length){const caster=state[side][i];if(caster.trigger==='BEFORE_BATTLE'&&caster.def>0){executeAbility(state,side,caster,i);settleDeaths(state);}if(state[side][i]===caster)i++;}}
}

function targets(state:BattleState,side:Side,c:BattleFighter,victim?:BattleFighter,killer?:BattleFighter):BattleFighter[]{
  const allies=state[side],enemies=state[side==='player'?'enemy':'player'];let scope:BattleFighter[]=[];
  if(c.targetType==='LOOSER'&&victim)return [victim];if(c.targetType==='WINNER'&&killer)return [killer];
  if(c.target==='SELF'&&c.targetType!=='NONE')return enemies.some(e=>e.types.includes(c.targetType))?[c]:[];
  if(c.target==='SELF')scope=[c];else if(c.target==='ALLY')scope=allies.filter(x=>x!==c);else if(c.target==='ENEMY')scope=c.trigger==='ON_KILL'?enemies.filter(x=>x.def>0).slice(0,1):enemies;else if(c.target==='ALL')scope=[...allies.filter(x=>x!==c),...enemies];
  if(c.targetType==='WINNER'||c.targetType==='LOOSER')return [];
  if(c.targetType==='RANDOM')return scope.length?[randomItem(scope)]:[];
  if(c.targetType==='NONE')return scope;
  return scope.filter(x=>x.types.includes(c.targetType));
}

function executeAbility(state:BattleState,side:Side,c:BattleFighter,index:number,victim?:BattleFighter,killer?:BattleFighter,priorDefense=0,depth=0):void{
  if(depth>2)return;const allies=state[side],enemies=state[side==='player'?'enemy':'player'];const chosen=targets(state,side,c,victim,killer);
  const stat=(field:'atk'|'def',buff:boolean,affected=chosen)=>{for(const target of affected){target[field]=roundStat(target[field],c.amount,buff);state.log.push(`${c.name}: ${field==='atk'?'ATK':'DEF'} ${target.name}`);}};
  if(c.powerType.startsWith('BUFF_')){stat(c.powerType.endsWith('ATA')?'atk':'def',true);return;}
  if(c.powerType.startsWith('DEBUFF_')){stat(c.powerType.endsWith('ATA')?'atk':'def',false);return;}
  if(c.powerType==='DECK_CHANGE'){
    const target=chosen[0];if(!target)return;
    if(c.id===11)[target.atk,target.def]=[target.def,target.atk];
    else if(c.id===26||c.id===13){if(side==='enemy')state.bannedNextRound.push(target.id);}
    else if(c.id===30&&enemies.length>1){const from=enemies.indexOf(target);const to=Math.floor(Math.random()*enemies.length);enemies.splice(from,1);enemies.splice(to,0,target);}
    state.log.push(`${c.name}: ${target.name}`);return;
  }
  if(c.powerType==='INVOKE'){
    const at=Math.min(index+1,allies.length);let summoned:BattleFighter|undefined;
    if(c.id===1){summoned=clone(original.get(1)!);summoned.atk=1;summoned.def=1;summoned.trigger='NONE';summoned.powerType='GENERAL';}
    else if([2,29,22].includes(c.id)){summoned={...c,id:-1,name:c.id===2?'Aranha':c.id===29?'Morcego':'Cabeça',atk:1,def:1,trigger:'NONE',powerType:'GENERAL',target:'NONE',targetType:'NONE',amount:'NONE'};}
    else if(c.id===6&&killer){const source=original.get(killer.id);summoned=source?clone(source):{...killer};}
    else if(c.id===9){const options=allies.slice(1);if(options.length){const chosen=randomItem(options),source=original.get(chosen.id);summoned=source?clone(source):{...chosen};}}
    else if(c.id===24){const dead=[...state.graveyard].reverse().find(x=>x!==c);if(dead){const source=original.get(dead.id);summoned=source?clone(source):{...dead};}}
    else if(c.id===7){const dead=state.graveyard.filter(x=>x!==c);if(dead.length){const chosen=randomItem(dead),source=original.get(chosen.id);summoned=source?clone(source):{...chosen};summoned.atk=Math.max(1,Math.trunc(summoned.atk*.5));summoned.def=Math.max(1,Math.trunc(summoned.def*.5));}}
    if(summoned){allies.splice(at,0,summoned);state.log.push(`${c.name} invokes ${summoned.name}`);}return;
  }
  if(c.id===32&&victim)c.def+=Math.trunc(priorDefense*.5);
  else if(c.id===20&&victim&&victim.id!==20){const source=original.get(victim.id);if(source)executeAbility(state,side,{...c,...source,name:c.name,atk:c.atk,def:c.def},index,victim,c,priorDefense,depth+1);}
  else if(c.id===23){const at=allies.indexOf(c);for(const neighbor of [allies[at-1],allies[at+1]].filter(Boolean))neighbor.def+=Math.trunc(neighbor.def*.5);}
}

function settleDeaths(state:BattleState):void{
  let processed=true;while(processed){processed=false;
    for(const side of ['player','enemy'] as Side[]){const team=state[side];for(let i=0;i<team.length;){const dead=team[i];if(dead.def>0){i++;continue;}team.splice(i,1);state.graveyard.push(dead);state.log.push(`${dead.name} defeated`);processed=true;if(dead.trigger==='ON_DEATH'){const killer=state.lastKiller.get(dead);executeAbility(state,side,dead,i,undefined,killer);}}}
  }
}

export function advanceBattle(state:BattleState):boolean{
  if(!state.player.length||!state.enemy.length)return false;
  const a=state.player[0],b=state.enemy[0],aBefore=a.def,bBefore=b.def;
  a.def=Math.max(0,a.def-b.atk);b.def=Math.max(0,b.def-a.atk);
  if(b.def<=0&&a.def>0)state.lastKiller.set(b,a);if(a.def<=0&&b.def>0)state.lastKiller.set(a,b);
  if(b.def<=0&&a.def>0&&a.trigger==='ON_KILL')executeAbility(state,'player',a,0,b,undefined,bBefore);
  if(a.def<=0&&b.def>0&&b.trigger==='ON_KILL')executeAbility(state,'enemy',b,0,a,undefined,aBefore);
  settleDeaths(state);return state.player.length>0&&state.enemy.length>0;
}
