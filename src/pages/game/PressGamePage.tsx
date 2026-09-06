import Flex from "../../common/components/Flex.tsx";
import styled from "styled-components";
import {useState, useEffect, useCallback, useRef} from "react";
import GameTimer from "./components/GameTimer.tsx";
import ReadyModal from "./components/ReadyModal.tsx";
import FinishModal from "./components/FinishModal.tsx";
import Header from "../../common/components/Header.tsx";
import Text from "../../common/components/Text.tsx";

const TIMER = 10;

function calcCoin(count: number): number {
    if (count >= 100) return 10;
    if (count >= 50) return 3;
    if (count >= 30) return 1;
    return 0;
}

export default function PressGamePage() {
    const [start, setStart] = useState<boolean>(false);
    const [end, setEnd] = useState<boolean>(false);
    const [isClear, setIsClear] = useState<"CLEAR" | "PLAY" | "FALL">("PLAY");
    const [pressCount, setPressCount] = useState<number>(0);
    const [levelCoin, setLevelCoin] = useState<number>(0);
    const [isKeyPressed, setIsKeyPressed] = useState<boolean>(false);
    const pressCountRef = useRef<number>(0);

    useEffect(() => {
        if (!start && isClear === "PLAY") {
            const timerId = setTimeout(() => setStart(true), 3000);
            return () => clearTimeout(timerId);
        }
    }, [isClear, start]);

    useEffect(() => {
        if (end) {
            setLevelCoin(calcCoin(pressCountRef.current));
            setIsClear("CLEAR");
            setStart(false);
        }
    }, [end]);

    const handlePress = useCallback(() => {
        if (!start || isClear !== "PLAY") return;
        pressCountRef.current += 1;
        setPressCount(pressCountRef.current);
    }, [start, isClear]);

    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.code === "Space") {
                e.preventDefault();
                setIsKeyPressed(true);
                handlePress();
            }
        };
        const onKeyUp = (e: KeyboardEvent) => {
            if (e.code === "Space") setIsKeyPressed(false);
        };
        window.addEventListener("keydown", onKeyDown);
        window.addEventListener("keyup", onKeyUp);
        return () => {
            window.removeEventListener("keydown", onKeyDown);
            window.removeEventListener("keyup", onKeyUp);
        };
    }, [handlePress]);

    useEffect(() => {
        if (isClear === "PLAY") {
            pressCountRef.current = 0;
            setPressCount(0);
            setEnd(false);
            setLevelCoin(0);
        }
    }, [isClear]);

    return (
        <PageWrapper>
            <Header hasBefore={true}/>
            {!start && isClear === "PLAY" && <ReadyModal/>}
            {isClear !== "PLAY" && (
                <FinishModal
                    fall={false}
                    clear={isClear === "CLEAR"}
                    gameFinish={false}
                    setStart={setStart}
                    setIsClear={setIsClear}
                    levelCoin={levelCoin}
                    gameType="press"
                />
            )}
            <ContentArea center gap={100}>
                <Flex center gap={40}>
                    <GameTimer timer={TIMER} start={start} stop={isClear !== "PLAY"} setEnd={setEnd}/>
                    <Text fontSize={54} fontWeight={700}>{pressCount}</Text>
                </Flex>
                <Flex center gap={24}>
                    <SpacebarButton $pressed={isKeyPressed} onClick={handlePress}>
                        스페이스
                    </SpacebarButton>
                    <Text fontSize={14} color={"#555"}>
                        * 키보드의 스페이스바를 빠르게 누르세요!! *
                    </Text>
                </Flex>
            </ContentArea>
        </PageWrapper>
    );
}

const PageWrapper = styled(Flex)`
    height: 100%;
    position: relative;
`;

const ContentArea = styled(Flex)`
    flex: 1;
    padding-top: 70px;
`;

const SpacebarButton = styled.button<{ $pressed: boolean }>`
    width: 240px;
    height: 70px;
    background: #F2F2F2;
    border: 3px solid #747474;
    border-radius: 16px;
    box-shadow: ${({$pressed}) => $pressed ? "0 3px 0 #747474" : "0 8px 0 #747474"};
    font-size: 38px;
    font-weight: 700;
    color: #747474;
    cursor: pointer;
    transform: ${({$pressed}) => $pressed ? "translateY(5px)" : "translateY(0)"};
    transition: transform 0.05s, box-shadow 0.05s;

    &:active {
        transform: translateY(5px);
        box-shadow: 0 3px 0 #747474;
    }
`;
