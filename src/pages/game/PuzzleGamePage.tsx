import {useState, useEffect, useMemo, useRef, useCallback} from "react";
import styled from "styled-components";
import Flex from "../../common/components/Flex.tsx";
import {useSelector} from "react-redux";
import type {RootState} from "../../redux/store.ts";
import FinishModal from "./components/FinishModal.tsx";
import GameLevelText from "./components/GameLevelText.tsx";

type EdgeType = "flat" | "out" | "in";

interface PieceEdges {
    top: EdgeType;
    right: EdgeType;
    bottom: EdgeType;
    left: EdgeType;
}

interface PuzzlePiece {
    id: number;
    row: number;
    col: number;
    edges: PieceEdges;
}

interface StageConfig {
    rows: number;
    cols: number;
    coin: number;
}

const STAGE_CONFIGS: StageConfig[] = [
    {rows: 2, cols: 2, coin: 2},
    {rows: 2, cols: 3, coin: 5},
    {rows: 2, cols: 5, coin: 10},
    {rows: 4, cols: 5, coin: 20},
];

function getStageConfig(level: number): StageConfig {
    return STAGE_CONFIGS[Math.min(level - 1, 3)];
}

function generatePuzzle(rows: number, cols: number): PuzzlePiece[] {
    const hEdges: EdgeType[][] = Array.from({length: rows - 1}, () =>
        Array.from({length: cols}, () => (Math.random() > 0.5 ? "out" : "in"))
    );
    const vEdges: EdgeType[][] = Array.from({length: rows}, () =>
        Array.from({length: cols - 1}, () => (Math.random() > 0.5 ? "out" : "in"))
    );

    return Array.from({length: rows * cols}, (_, idx) => {
        const r = Math.floor(idx / cols);
        const c = idx % cols;
        return {
            id: idx,
            row: r,
            col: c,
            edges: {
                top: r === 0 ? "flat" : hEdges[r - 1][c] === "out" ? "in" : "out",
                bottom: r === rows - 1 ? "flat" : hEdges[r][c],
                left: c === 0 ? "flat" : vEdges[r][c - 1] === "out" ? "in" : "out",
                right: c === cols - 1 ? "flat" : vEdges[r][c],
            },
        };
    });
}

const BOARD_WIDTH = 260;

function getPiecePath(edges: PieceEdges, s: number, ox: number, oy: number): string {
    const t = s * 0.22;
    const tw = s * 0.4;
    const tm = (s - tw) / 2;

    const top =
        edges.top === "flat" ? `h ${s}` :
        edges.top === "out" ? `h ${tm} v ${-t} h ${tw} v ${t} h ${tm}` :
        `h ${tm} v ${t} h ${tw} v ${-t} h ${tm}`;

    const right =
        edges.right === "flat" ? `v ${s}` :
        edges.right === "out" ? `v ${tm} h ${t} v ${tw} h ${-t} v ${tm}` :
        `v ${tm} h ${-t} v ${tw} h ${t} v ${tm}`;

    const bottom =
        edges.bottom === "flat" ? `h ${-s}` :
        edges.bottom === "out" ? `h ${-tm} v ${t} h ${-tw} v ${-t} h ${-tm}` :
        `h ${-tm} v ${-t} h ${-tw} v ${t} h ${-tm}`;

    const left =
        edges.left === "flat" ? `v ${-s}` :
        edges.left === "out" ? `v ${-tm} h ${-t} v ${-tw} h ${t} v ${-tm}` :
        `v ${-tm} h ${t} v ${-tw} h ${-t} v ${-tm}`;

    return `M ${ox} ${oy} ${top} ${right} ${bottom} ${left} Z`;
}

const DRAWER_CONTENT_HEIGHT = 220;
const PEEK_HEIGHT = 70;

export default function PuzzleGamePage() {
    const puzzleLevel = useSelector((state: RootState) => state.game.puzzleLevel);

    const config = useMemo(() => getStageConfig(puzzleLevel), [puzzleLevel]);

    const [isClear, setIsClear] = useState<"CLEAR" | "PLAY" | "FALL">("PLAY");
    const [start, setStart] = useState(true);
    const [placedIds, setPlacedIds] = useState<Set<number>>(new Set());
    const [draggingId, setDraggingId] = useState<number | null>(null);
    const [draggingPos, setDraggingPos] = useState({x: 0, y: 0});
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [genKey, setGenKey] = useState(0);

    const pieces = useMemo(
        () => generatePuzzle(config.rows, config.cols),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [config.rows, config.cols, genKey]
    );

    const shuffledIds = useMemo(() => {
        const ids = pieces.map(p => p.id);
        for (let i = ids.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [ids[i], ids[j]] = [ids[j], ids[i]];
        }
        return ids;
    }, [pieces]);

    const boardRef = useRef<SVGSVGElement>(null);

    const S = BOARD_WIDTH / config.cols;
    const T = S * 0.22;
    const boardHeight = S * config.rows;
    const pSvgSize = S + 2 * T;
    const pieceDisplaySize = config.cols <= 2 ? 65 : config.cols <= 3 ? 60 : 50;

    const isFirstRender = useRef(true);
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return;
        }
        if (isClear === "PLAY") {
            setPlacedIds(new Set());
            setDrawerOpen(false);
            setGenKey(k => k + 1);
        }
    }, [isClear]);

    const handlePieceDown = useCallback((e: React.PointerEvent, id: number) => {
        if (isClear !== "PLAY" || !drawerOpen) return;
        e.preventDefault();
        setDraggingId(id);
        setDraggingPos({x: e.clientX, y: e.clientY});
    }, [isClear, drawerOpen]);

    const handleMove = useCallback((e: React.PointerEvent) => {
        if (draggingId === null) return;
        e.preventDefault();
        setDraggingPos({x: e.clientX, y: e.clientY});
    }, [draggingId]);

    const handleUp = useCallback((e: React.PointerEvent) => {
        if (draggingId === null) return;

        if (boardRef.current) {
            const rect = boardRef.current.getBoundingClientRect();
            const relX = e.clientX - rect.left;
            const relY = e.clientY - rect.top;

            if (relX >= 0 && relX <= rect.width && relY >= 0 && relY <= rect.height) {
                const col = Math.floor((relX / rect.width) * config.cols);
                const row = Math.floor((relY / rect.height) * config.rows);
                const slotId = row * config.cols + col;

                if (slotId === draggingId && !placedIds.has(slotId)) {
                    const next = new Set(placedIds);
                    next.add(slotId);
                    setPlacedIds(next);
                    if (next.size === pieces.length) {
                        setIsClear("CLEAR");
                    }
                }
            }
        }

        setDraggingId(null);
    }, [draggingId, config.cols, config.rows, placedIds, pieces.length]);

    const draggingPiece = draggingId !== null ? pieces.find(p => p.id === draggingId) : null;
    const drawerIds = shuffledIds.filter(id => !placedIds.has(id));

    return (
        <PageWrapper onPointerMove={handleMove} onPointerUp={handleUp}>
            {isClear !== "PLAY" && (
                <FinishModal
                    fall={false}
                    clear={isClear === "CLEAR"}
                    gameFinish={isClear === "CLEAR" && puzzleLevel === 4}
                    setStart={setStart}
                    setIsClear={setIsClear}
                    levelCoin={config.coin}
                    gameType="puzzle"
                />
            )}

            <ContentArea>
                <Flex row center gap={24} style={{marginBottom: 20}}>
                    <GameLevelText level={puzzleLevel}/>
                </Flex>

                <BoardContainer>
                    <StageBadge>{puzzleLevel}단계</StageBadge>
                    <svg
                        ref={boardRef}
                        width={BOARD_WIDTH}
                        height={boardHeight}
                        viewBox={`0 0 ${BOARD_WIDTH} ${boardHeight}`}
                        style={{display: "block"}}
                    >
                        {pieces.map(piece =>
                            placedIds.has(piece.id) && (
                                <path
                                    key={piece.id}
                                    d={getPiecePath(piece.edges, S, piece.col * S, piece.row * S)}
                                    fill="#1a1a1a"
                                />
                            )
                        )}
                    </svg>
                </BoardContainer>
            </ContentArea>

            <Drawer open={drawerOpen}>
                <DrawerHandle onClick={() => setDrawerOpen(o => !o)}>
                    <HandleBar/>
                    <HandleArrow open={drawerOpen}>▲</HandleArrow>
                </DrawerHandle>
                <DrawerContent>
                    {drawerIds.map(id => {
                        const piece = pieces.find(p => p.id === id)!;
                        return (
                            <PieceWrapper
                                key={id}
                                onPointerDown={e => handlePieceDown(e, id)}
                                style={{opacity: draggingId === id ? 0.25 : 1}}
                            >
                                <svg
                                    width={pieceDisplaySize}
                                    height={pieceDisplaySize}
                                    viewBox={`0 0 ${pSvgSize} ${pSvgSize}`}
                                    style={{display: "block", touchAction: "none"}}
                                >
                                    <path d={getPiecePath(piece.edges, S, T, T)} fill="#1a1a1a"/>
                                </svg>
                            </PieceWrapper>
                        );
                    })}
                </DrawerContent>
            </Drawer>

            {draggingPiece && (
                <svg
                    width={pSvgSize}
                    height={pSvgSize}
                    viewBox={`0 0 ${pSvgSize} ${pSvgSize}`}
                    style={{
                        position: "fixed",
                        left: draggingPos.x - pSvgSize / 2,
                        top: draggingPos.y - pSvgSize / 2,
                        pointerEvents: "none",
                        zIndex: 300,
                        touchAction: "none",
                        opacity: 0.9,
                    }}
                >
                    <path d={getPiecePath(draggingPiece.edges, S, T, T)} fill="#1a1a1a"/>
                </svg>
            )}
        </PageWrapper>
    );
}

const PageWrapper = styled.div`
    width: 100%;
    height: 100%;
    position: relative;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    touch-action: none;
`;

const ContentArea = styled.div`
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 20px 20px ${PEEK_HEIGHT + 16}px;
`;

const BoardContainer = styled.div`
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    border: 2px solid rgba(255, 255, 255, 0.75);
    border-radius: 20px;
    background-color: rgba(255, 255, 255, 0.15);
    padding: 16px 22px 20px;
`;

const StageBadge = styled.div`
    font-family: "MemomentKkukkukk", sans-serif;
    font-size: 20px;
    color: #fff;
`;

const Drawer = styled.div<{open: boolean}>`
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    height: ${DRAWER_CONTENT_HEIGHT + PEEK_HEIGHT}px;
    background-color: #ffffff;
    border-radius: 20px 20px 0 0;
    border-top: 1.5px solid rgba(0, 0, 0, 0.08);
    box-shadow: 0 -4px 20px rgba(0, 0, 0, 0.1);
    transform: translateY(${({open}) => (open ? 0 : DRAWER_CONTENT_HEIGHT)}px);
    transition: transform 0.3s ease;
    z-index: 10;
`;

const DrawerHandle = styled.div`
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 10px 0 8px;
    gap: 5px;
    cursor: pointer;
    user-select: none;
`;

const HandleBar = styled.div`
    width: 42px;
    height: 4px;
    background-color: rgba(0, 0, 0, 0.15);
    border-radius: 2px;
`;

const HandleArrow = styled.div<{open: boolean}>`
    font-size: 11px;
    color: rgba(0, 0, 0, 0.3);
    transform: ${({open}) => (open ? "rotate(180deg)" : "rotate(0deg)")};
    transition: transform 0.3s ease;
`;

const DrawerContent = styled.div`
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    align-content: flex-start;
    gap: 10px;
    padding: 4px 16px 16px;
    max-height: ${DRAWER_CONTENT_HEIGHT}px;
    overflow-y: auto;
    scrollbar-width: none;

    &::-webkit-scrollbar {
        display: none;
    }
`;

const PieceWrapper = styled.div`
    touch-action: none;
    user-select: none;
    cursor: grab;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: opacity 0.15s;

    &:active {
        cursor: grabbing;
    }
`;
