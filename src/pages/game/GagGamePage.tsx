import * as React from "react";
import {useState, useMemo, useRef, useEffect} from "react";
import styled from "styled-components";
import Flex from "../../common/components/Flex.tsx";
import Text from "../../common/components/Text.tsx";
import Header from "../../common/components/Header.tsx";
import {useDispatch, useSelector} from "react-redux";
import type {RootState} from "../../redux/store.ts";
import {setMoney} from "../../redux/userSlice.ts";
import {BoldText} from "../../common/components/styles/BoldText.ts";
import RoundButton from "../../common/components/RoundButton.tsx";
import {gagData} from "../../data/gagData.ts";

function normalize(str: string) {
    return str.trim().replace(/\s+/g, "").toLowerCase();
}

const COIN_PER_CORRECT = 2;

export default function GagGamePage() {
    const dispatch = useDispatch();
    const money = useSelector((state: RootState) => state.user.money);
    const coin = useSelector((state: RootState) => state.user.coin);
    const nickname = useSelector((state: RootState) => state.user.nickname);

    const [index, setIndex] = useState(() => Math.floor(Math.random() * gagData.length));
    const [input, setInput] = useState("");
    const [result, setResult] = useState<"correct" | "wrong" | null>(null);
    const [score, setScore] = useState(0);
    const [answered, setAnswered] = useState<Set<number>>(new Set());
    const inputRef = useRef<HTMLInputElement>(null);

    const current = useMemo(() => gagData[index] ?? null, [index]);

    const awardCoin = () => {
        const newMoney = money + COIN_PER_CORRECT;
        dispatch(setMoney(newMoney));
        const users = JSON.parse(localStorage.getItem("user") || "[]");
        if (nickname && users.length > 0) {
            const updated = users.map((u: { nickname: string; money: number }) =>
                u.nickname === nickname ? {...u, money: newMoney} : u
            );
            localStorage.setItem("user", JSON.stringify(updated));
        }
    };

    const goNext = () => {
        const remaining = gagData
            .map((_, i) => i)
            .filter(i => !answered.has(i) && i !== index);
        if (remaining.length === 0) {
            setIndex(-1);
            setResult(null);
            return;
        }
        const next = remaining[Math.floor(Math.random() * remaining.length)];
        setIndex(next);
        setInput("");
        setResult(null);
        setTimeout(() => inputRef.current?.focus(), 50);
    };

    const handleSubmit = () => {
        if (result !== null || !current) return;
        const isCorrect = normalize(input) === normalize(current.answer);
        if (isCorrect) {
            setResult("correct");
            setScore(s => s + 1);
            setAnswered(prev => new Set(prev).add(index));
            awardCoin();
        } else {
            setResult("wrong");
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Enter") handleSubmit();
    };

    const handleRestart = () => {
        setIndex(Math.floor(Math.random() * gagData.length));
        setInput("");
        setResult(null);
        setScore(0);
        setAnswered(new Set());
        setTimeout(() => inputRef.current?.focus(), 50);
    };

    useEffect(() => {
        inputRef.current?.focus();
    }, []);

    const isFinished = index === -1;

    return (
        <Flex height={"100%"} gap={0}>
            <Header hasBefore={true}/>

            {result !== null && current && (
                <ResultOverlay center gap={40}>
                    <Flex center gap={16}>
                        <BoldText>{result === "correct" ? "정답!" : "오답!"}</BoldText>
                        {result === "correct" ? (
                            <CoinBadge row center gap={6}>
                                <img src={`/assets/img/coin/${coin}.svg`} alt="coin" height={34}/>
                                <Text fontSize={24} color={"#00496F"}>+{COIN_PER_CORRECT}</Text>
                            </CoinBadge>
                        ) : (
                            <WrongAnswerBox center gap={6}>
                                <Text fontSize={16} color={"#aaa"}>정답</Text>
                                <Text fontSize={22} color={"#00496F"}>{current.answer}</Text>
                            </WrongAnswerBox>
                        )}
                    </Flex>
                    <div onClick={goNext}>
                        <RoundButton text={"다음 문제"}/>
                    </div>
                </ResultOverlay>
            )}

            {isFinished ? (
                <Flex center height={"100%"} gap={24}>
                    <BoldText style={{color: "#00496F", textShadow: "none"}}>모든 문제 완료!</BoldText>
                    <Text fontSize={22} color={"#00496F"} center>최종 점수: {score} / {gagData.length}</Text>
                    <div onClick={handleRestart}>
                        <RoundButton text={"다시 하기"}/>
                    </div>
                </Flex>
            ) : (
                <Flex center height={"100%"} gap={30}>
                    <ScoreText>맞춘 개수: {score} / {gagData.length}</ScoreText>
                    {current && (
                        <Flex center gap={24} width={"100%"}>
                            <QuestionBox center>
                                <QuestionText>{current.question}</QuestionText>
                            </QuestionBox>
                            <Flex center gap={12} width={"100%"}>
                                <StyledInput
                                    ref={inputRef}
                                    value={input}
                                    onChange={e => setInput(e.target.value)}
                                    onKeyDown={handleKeyDown}
                                    placeholder="정답을 입력하세요"
                                />
                                <SubmitButton onClick={handleSubmit}>확인</SubmitButton>
                            </Flex>
                        </Flex>
                    )}
                </Flex>
            )}
        </Flex>
    );
}

const ResultOverlay = styled(Flex)`
    z-index: 1;
    position: absolute;
    width: 100%;
    height: 100%;
    background-color: rgba(0, 0, 0, 0.5);
    backdrop-filter: blur(8px);
`;

const CoinBadge = styled(Flex)`
    width: 110px;
    height: 48px;
    border-radius: 8px;
    background-color: rgba(255, 255, 255, 0.7);
`;

const WrongAnswerBox = styled(Flex)`
    background-color: rgba(255, 255, 255, 0.85);
    border-radius: 12px;
    padding: 12px 24px;
    min-width: 200px;
`;

const ScoreText = styled.div`
    font-family: "MemomentKkukkukk", sans-serif;
    font-size: 18px;
    color: #00496F;
`;

const QuestionBox = styled(Flex)`
    width: 300px;
    min-height: 120px;
    background-color: #ffffff;
    border-radius: 20px;
    padding: 20px;
    box-shadow: 0 4px 12px rgba(0, 73, 111, 0.15);
`;

const QuestionText = styled.div`
    font-family: "MemomentKkukkukk", sans-serif;
    font-size: 20px;
    color: #00496F;
    text-align: center;
    line-height: 1.5;
    word-break: keep-all;
`;

const StyledInput = styled.input`
    font-family: "MemomentKkukkukk", sans-serif;
    width: 280px;
    height: 52px;
    border-radius: 12px;
    border: 2px solid #00496F;
    background-color: #ffffff;
    font-size: 18px;
    color: #00496F;
    text-align: center;
    outline: none;
    padding: 0 12px;
    box-sizing: border-box;

    &::placeholder {
        color: #aaa;
    }
`;

const SubmitButton = styled.button`
    font-family: "MemomentKkukkukk", sans-serif;
    width: 160px;
    height: 52px;
    border-radius: 12px;
    border: none;
    background-color: #00496F;
    color: #ffffff;
    font-size: 20px;
    cursor: pointer;

    &:active {
        opacity: 0.8;
    }
`;
