import test from 'node:test';
import assert from 'node:assert/strict';
import {blankState,validateState,generateQuests,completeQuest,goalProgress} from '../core.js';

test('Windows-shaped JSON round trips without losing unrelated fields',()=>{
  const state=blankState();state.MatrixRevision=2;state.NextMoves=[{Id:'record',Action:'step'}];state.Goals=[{Name:'Weight',CurrentValue:73,StartValue:70,TargetValue:76}];
  const loaded=validateState(JSON.parse(JSON.stringify(state)));
  assert.deepEqual(loaded.NextMoves,state.NextMoves);assert.equal(goalProgress(loaded.Goals[0]),50);assert.equal(loaded.Matrix.Directions.length,8);
});
test('three distinct directions; repeated generation is idempotent',()=>{
  const state=blankState();for(const d of state.Matrix.Directions){d.Items[0].Title='Practice';d.Items[0].IsEnabled=true;}
  assert.equal(generateQuests(state),3);assert.equal(new Set(state.Quests.map(q=>q.SourceMatrixDirectionId)).size,3);assert.equal(generateQuests(state),0);
});
test('optional life cells and completed milestones never become daily quests',()=>{
  const state=blankState();const d=state.Matrix.Directions[7];d.Items[0].Title='Read';d.Items[0].IsEnabled=false;d.Items[1].Title='Milestone';d.Items[1].Kind='milestone';d.Items[1].IsEnabled=true;d.Items[1].CompletionCount=1;
  assert.equal(generateQuests(state),0);
});
test('completing a quest once updates XP and its source item exactly once',()=>{
  const state=blankState();const item=state.Matrix.Directions[0].Items[0];item.Title='Practice';item.IsEnabled=true;generateQuests(state);const q=state.Quests[0];
  assert.equal(completeQuest(state,q.Id),true);assert.equal(completeQuest(state,q.Id),false);assert.equal(state.Xp,5);assert.equal(item.CompletionCount,1);
});
test('reject invalid imports without accepting broken collections',()=>{
  assert.throws(()=>validateState({Matrix:{MainGoal:'x',Directions:[]}}));const state=blankState();state.Quests=[{Title:'x',XpReward:-1}];assert.throws(()=>validateState(state));
});
test('repair legacy Windows localization on matrix quests while preserving custom quests',()=>{
  const state=blankState(),item=state.Matrix.Directions[0].Items[0];item.Title='Actual matrix action';
  state.Quests=[{Id:'matrix',Title:'Wrong legacy title',LocalizationKey:'Quest.Japanese',Type:'MATRIX',SourceMatrixItemId:item.Id,XpReward:5,IsCompleted:false},{Id:'custom',Title:'My own task',Type:'DAILY',XpReward:5}];
  const loaded=validateState(state);assert.equal(loaded.Quests[0].Title,item.Title);assert.equal(loaded.Quests[0].LocalizationKey,null);assert.equal(loaded.Quests[1].Title,'My own task');
});
