// PRELIM-004 FR-005 미리 체크 규칙 시험. 돌리기: node --test "app/(app)/prelim/new/round-pick.test.mjs"
import assert from "node:assert/strict";
import { test } from "node:test";
import { jobChoices, pickRounds } from "./round-pick.ts";

const r = (recruitment, job_group, employment, held_on) => ({ recruitment, job_group, employment, held_on, count: 1 });

// 회의록 예시 1·3 모양. 일부러 일자 순서를 섞어 둠
const LIST = [
  r("제2차 직원채용", "행정직", "정규직", "2026-08-20"),
  r("2026년 4차 청년인턴", "연구직", "인턴", "2026-11-10"),
  r("2026년 1차 전문연구직", "전문연구직", "정규", "2026-03-01"),
  r("2026년 3차 청년인턴", "연구직", "인턴", "2026-09-01"),
  r("2026년 4차 연구직", "연구직/전문연구직", "계약직", "2026-11-05"),
  r("제2차 직원채용", "연구직", "정규직", "2026-08-21"),
  r("일자 없는 공고", "연구직", "인턴", null),
];
const names = (rounds) => [...new Set(rounds.map((x) => `${x.recruitment}|${x.job_group}`))].sort();

test("PRELIM-004/AC-007 예시 1: 청년인턴 채용은 직전, 같은 직군 최근, 최근 정규직·계약직 공고", () => {
  assert.deepEqual(names(pickRounds(LIST, "연구직", "인턴")), [
    "2026년 3차 청년인턴|연구직",
    "2026년 4차 연구직|연구직/전문연구직",
    "2026년 4차 청년인턴|연구직",
  ]);
});

test("PRELIM-004/AC-007 예시 2: 296 이 최신일 때 인턴 채용", () => {
  const list = [
    r("296 청년인턴", "연구직", "인턴", "2026-05-01"),
    r("294 전문연구직", "전문연구직", "정규직", "2026-03-01"),
    r("292 청년인턴", "연구직", "인턴", "2026-02-01"),
  ];
  assert.deepEqual(names(pickRounds(list, "연구직", "인턴")), ["292 청년인턴|연구직", "294 전문연구직|전문연구직", "296 청년인턴|연구직"]);
});

test("PRELIM-004/AC-007 예시 3: 정규직이 있으면 더하지 않고, 고용형태 끝의 직은 없어도 같음", () => {
  assert.deepEqual(names(pickRounds(LIST, "전문연구직", "정규직")), [
    "2026년 1차 전문연구직|전문연구직",
    "2026년 4차 청년인턴|연구직",
  ]);
});

test("PRELIM-004/AC-007 고른 공고의 다른 직군 회차도 체크", () => {
  assert.deepEqual(names(pickRounds(LIST, "행정직", "정규직")), [
    "2026년 4차 청년인턴|연구직",
    "제2차 직원채용|연구직",
    "제2차 직원채용|행정직",
  ]);
});

test("PRELIM-004/AC-007 나눈 직군 낱말이 겹치면 같은 직군", () => {
  const list = [r("새 공고", "행정직", "인턴", "2026-12-01"), ...LIST];
  assert.deepEqual(names(pickRounds(list, "전문연구직", "계약직")), ["2026년 4차 연구직|연구직/전문연구직", "새 공고|행정직"]);
});

test("PRELIM-004/AC-007 회차 목록이 비면 아무것도 체크하지 않음", () => {
  assert.deepEqual(pickRounds([], "연구직", "인턴"), []);
});

test("PRELIM-004/AC-007 고르기 목록은 나눈 직군과 적힌 고용형태 짝", () => {
  assert.deepEqual(jobChoices(LIST), [
    ["연구직", "계약직"],
    ["연구직", "인턴"],
    ["연구직", "정규직"],
    ["전문연구직", "계약직"],
    ["전문연구직", "정규"],
    ["행정직", "정규직"],
  ]);
});
