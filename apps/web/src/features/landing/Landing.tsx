import { Suspense } from 'react';
import { Categories } from './Categories';
import { Departure } from './Departure';
import { Doorway } from './Doorway';
import { Flood } from './Flood';
import { Questions } from './Questions';
import * as flood from './Flood.css';

// 첫 화면의 이야기. 스크롤하면 차례로 이어진다.
// 한옥 문이 열린다 → 정보가 쏟아지고 캐릭터가 거둬 셋만 남긴다 → 몇 번 고르면 추천이 나온다
// → 네 분야 → 해 뜨는 바다에서 출발한다.
export function Landing() {
  // data-companion-stage: 화면을 돌아다니는 캐릭터가 이 구역에서는 물러난다(features/companion).
  return (
    <main data-companion-stage>
      <Doorway />
      {/* 장소를 기다리는 동안에도 길이를 지켜 스크롤 자리가 밀리지 않게 한다. */}
      <Suspense fallback={<div className={flood.scene} />}>
        <Flood />
      </Suspense>
      <Questions />
      <Categories />
      <Departure />
    </main>
  );
}
