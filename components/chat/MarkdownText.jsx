/**
 * components/chat/MarkdownText.jsx
 * Custom markdown renderer built with pure React Native.
 * No external dependencies — works with React 19.
 *
 * Supports:
 * - ### Headings (h1, h2, h3)
 * - **bold** and *italic*
 * - `inline code`
 * - ```code blocks```
 * - - bullet lists
 * - 1. numbered lists
 * - > blockquotes
 * - --- horizontal rules
 * - Plain paragraphs
 */
import { View, Text, ScrollView, StyleSheet } from "react-native";

// Parse inline styles: bold, italic, inline code
function parseInline(text, baseStyle) {
  const parts = [];
  let remaining = text;
  let key = 0;

  while (remaining.length > 0) {
    // Inline code
    const codeMatch = remaining.match(/^(.*?)`([^`]+)`(.*)/s);
    if (codeMatch) {
      if (codeMatch[1]) parts.push(<Text key={key++} style={baseStyle}>{codeMatch[1]}</Text>);
      parts.push(<Text key={key++} style={s.inlineCode}>{codeMatch[2]}</Text>);
      remaining = codeMatch[3];
      continue;
    }

    // Bold
    const boldMatch = remaining.match(/^(.*?)\*\*(.+?)\*\*(.*)/s);
    if (boldMatch) {
      if (boldMatch[1]) parts.push(<Text key={key++} style={baseStyle}>{boldMatch[1]}</Text>);
      parts.push(<Text key={key++} style={[baseStyle, s.bold]}>{boldMatch[2]}</Text>);
      remaining = boldMatch[3];
      continue;
    }

    // Italic
    const italicMatch = remaining.match(/^(.*?)\*(.+?)\*(.*)/s);
    if (italicMatch) {
      if (italicMatch[1]) parts.push(<Text key={key++} style={baseStyle}>{italicMatch[1]}</Text>);
      parts.push(<Text key={key++} style={[baseStyle, s.italic]}>{italicMatch[2]}</Text>);
      remaining = italicMatch[3];
      continue;
    }

    // No more matches
    parts.push(<Text key={key++} style={baseStyle}>{remaining}</Text>);
    break;
  }

  return parts.length === 1 && !text.includes("**") && !text.includes("*") && !text.includes("`")
    ? <Text style={baseStyle}>{text}</Text>
    : <Text>{parts}</Text>;
}

export default function MarkdownText({ content }) {
  if (!content) return null;

  const lines = content.split("\n");
  const elements = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Code block ```
    if (line.trim().startsWith("```")) {
      const lang = line.trim().slice(3).trim();
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      elements.push(
        <View key={key++} style={s.codeBlock}>
          {lang ? (
            <Text style={s.codeLang}>{lang}</Text>
          ) : null}
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <Text style={s.codeText}>{codeLines.join("\n")}</Text>
          </ScrollView>
        </View>
      );
      i++;
      continue;
    }

    // Heading ###
    if (line.startsWith("### ")) {
      elements.push(
        <Text key={key++} style={s.h3}>{line.slice(4)}</Text>
      );
      i++;
      continue;
    }
    if (line.startsWith("## ")) {
      elements.push(
        <Text key={key++} style={s.h2}>{line.slice(3)}</Text>
      );
      i++;
      continue;
    }
    if (line.startsWith("# ")) {
      elements.push(
        <Text key={key++} style={s.h1}>{line.slice(2)}</Text>
      );
      i++;
      continue;
    }

    // Horizontal rule ---
    if (line.trim() === "---" || line.trim() === "***") {
      elements.push(<View key={key++} style={s.hr} />);
      i++;
      continue;
    }

    // Blockquote >
    if (line.startsWith("> ")) {
      elements.push(
        <View key={key++} style={s.blockquote}>
          {parseInline(line.slice(2), s.blockquoteText)}
        </View>
      );
      i++;
      continue;
    }

    // Bullet list - or *
    if (line.match(/^(\s*)([-*+])\s+/)) {
      const indent = line.match(/^(\s*)/)[1].length;
      const text = line.replace(/^\s*[-*+]\s+/, "");
      elements.push(
        <View key={key++} style={[s.listItem, { paddingLeft: 8 + indent * 8 }]}>
          <Text style={s.bullet}>•</Text>
          <View style={{ flex: 1 }}>{parseInline(text, s.listText)}</View>
        </View>
      );
      i++;
      continue;
    }

    // Numbered list 1.
    if (line.match(/^\s*\d+\.\s+/)) {
      const num = line.match(/^(\s*)(\d+)\./);
      const indent = num[1].length;
      const number = num[2];
      const text = line.replace(/^\s*\d+\.\s+/, "");
      elements.push(
        <View key={key++} style={[s.listItem, { paddingLeft: 8 + indent * 8 }]}>
          <Text style={s.bulletNum}>{number}.</Text>
          <View style={{ flex: 1 }}>{parseInline(text, s.listText)}</View>
        </View>
      );
      i++;
      continue;
    }

    // Empty line
    if (line.trim() === "") {
      elements.push(<View key={key++} style={s.spacer} />);
      i++;
      continue;
    }

    // Regular paragraph
    elements.push(
      <View key={key++} style={s.paragraph}>
        {parseInline(line, s.bodyText)}
      </View>
    );
    i++;
  }

  return <View style={s.container}>{elements}</View>;
}

const s = StyleSheet.create({
  container:     { flex: 1 },
  bodyText:      { color: "#e2e8f0", fontSize: 15, lineHeight: 24 },
  bold:          { fontWeight: "700", color: "#ffffff" },
  italic:        { fontStyle: "italic", color: "#cbd5e1" },
  inlineCode:    { fontFamily: "monospace", backgroundColor: "#0f172a", color: "#a5b4fc", paddingHorizontal: 5, paddingVertical: 2, borderRadius: 4, fontSize: 13 },
  h1:            { color: "#ffffff", fontSize: 22, fontWeight: "700", marginTop: 12, marginBottom: 6, lineHeight: 28 },
  h2:            { color: "#f1f5f9", fontSize: 19, fontWeight: "700", marginTop: 10, marginBottom: 4, lineHeight: 25 },
  h3:            { color: "#e2e8f0", fontSize: 16, fontWeight: "700", marginTop: 8, marginBottom: 3, lineHeight: 22 },
  hr:            { height: 1, backgroundColor: "#334155", marginVertical: 10 },
  blockquote:    { borderLeftWidth: 3, borderLeftColor: "#6366f1", paddingLeft: 12, marginVertical: 4, backgroundColor: "#1e293b", borderRadius: 4, paddingVertical: 6 },
  blockquoteText: { color: "#94a3b8", fontSize: 14, fontStyle: "italic", lineHeight: 22 },
  listItem:      { flexDirection: "row", alignItems: "flex-start", marginVertical: 2 },
  bullet:        { color: "#6366f1", fontSize: 15, marginRight: 8, marginTop: 2, width: 12 },
  bulletNum:     { color: "#6366f1", fontSize: 14, fontWeight: "600", marginRight: 6, minWidth: 20 },
  listText:      { color: "#e2e8f0", fontSize: 15, lineHeight: 22, flex: 1 },
  codeBlock:     { backgroundColor: "#0f172a", borderRadius: 10, padding: 14, marginVertical: 8, borderWidth: 1, borderColor: "#334155" },
  codeLang:      { color: "#6366f1", fontSize: 11, fontWeight: "600", marginBottom: 6, textTransform: "uppercase", letterSpacing: 1 },
  codeText:      { fontFamily: "monospace", color: "#a5b4fc", fontSize: 13, lineHeight: 20 },
  paragraph:     { marginVertical: 2 },
  spacer:        { height: 6 },
});
