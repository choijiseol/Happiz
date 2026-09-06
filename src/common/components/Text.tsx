import styled from "styled-components";

const Text = styled.span<{
    fontSize?: number;
    fontWeight?: number;
    color?: string;
    center?: boolean;
}>`
    font-family: "MemomentKkukkukk", sans-serif;
    font-size: ${({fontSize}) => fontSize}px;
    font-weight: ${({fontWeight}) => fontWeight};
    color: ${({color}) => color};
    text-align: ${({ center }) => (center ? "center" : "left")};
`

export default Text;