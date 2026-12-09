\version "2.24.0"
\header {
  title = "Coordinación en swing · «Deck the Halls»"
  subtitle = "Sesión 17 · Jazz"
  composer = "melodía tradicional galesa"
  arranger = "arreglo original con shells"
  tagline = ##f
}
#(set-global-staff-size 17)
\paper { #(set-paper-size "a4") indent = 0 }

% Shells de la izquierda, en blancas (tiempos 1 y 3)
sC  = \fixed c { <c-5 e-3>2 <c e> }
sDm = \fixed c { <d-5 f-3>2 <d f> }
sG  = \fixed c { <g,-5 f-1>2 <g, f> }
sD  = \fixed c { <d-5 fis-3>2 <d fis> }

% A: escalera de coordinación
harmA = \chordmode { c1:maj7 d:m7 g:7 c:maj7 c:maj7 d:m7 g:7 c:maj7 }
rhA = \fixed c' {
  \clef treble \key c \major \time 4/4
  e2-3^"1 · a la vez" g-5 | f-4 d-2 | d4-2^"2 · negras" e-3 f-4 d-2 | e-3 d-2 c2-1 | \break
  e8-3^"3 · corcheas swing" f g e d e c d | f8 e d f e d c d |
  d4^"4 · anticipación" r8 f8~ f4 d | e4 r8 g8~ g2 \bar "|."
}
lhA = {
  \clef bass \key c \major \time 4/4
  \sC | \sDm | \sG | \sC | \sC | \sDm | \sG | \fixed c { <c e>1 } \bar "|."
}

% B: cifrado con dos dominantes secundarias (A7 y D7)
harmB = \chordmode { c1:maj7 a:7 d:m7 g:7 c:maj7 d:7 g:7 c:maj7 }
barras = {
  \clef bass \key c \major \time 4/4
  \improvisationOn
  \repeat unfold 4 { d2 d | } \break
  \repeat unfold 4 { d2 d | }
  \improvisationOff \bar "|."
}

% Canción: «Deck the Halls»
harmC = \chordmode {
  c1:maj7 c:maj7 d2:m7 g:7 c1:maj7
  c1:maj7 c:maj7 d2:m7 g:7 c1:maj7
  d1:m7 c2:maj7 g:7 d1:7 g:7
  c1:maj7 c:maj7 d2:m7 g:7 c1:6
}
rhC = \fixed c' {
  \clef treble \key c \major \time 4/4 \tempo "Swing" 4 = 120
  g4.-5 f8-4 e4-3 d-2 | c-1 d-2 e-3 c-1 | d8-3 e-4 f-5 d-3 e4.-4 d8-3 | c4-2 b,-1 c2-2 | \break
  g4. f8 e4 d | c d e c | d8 e f d e4. d8 | c4 b, c2 | \break
  d4.-1 e8-2 f4-3 d-1 | e4.-2 f8-3 g4-4 d-1 | e8-1 fis-2 g4-1 a8-2 b-3 c'4-4 | b4-3 a-2 g2-1 | \break
  g4.-5 f8-4 e4-3 d-2 | c-1 d e c | a8-5 a a a g4.-4 f8-3 | e4-2 d-1 c2-1 \bar "|."
}
lhC = {
  \clef bass \key c \major \time 4/4
  \sC | \sC | \fixed c { <d f>2 <g, f> } | \sC |
  \sC | \sC | \fixed c { <d f>2 <g, f> } | \sC |
  \sDm | \fixed c { <c e>2 <g, f> } | \sD | \sG |
  \sC | \sC | \fixed c { <d f>2 <g, f> } | \fixed c { <c e>1 } \bar "|."
}

\markup \column {
  \line { \bold "Ejercicio A (coordinación, 3')" — la izquierda toca siempre en 1 y 3. La derecha sube un escalón cada 2 compases: }
  \line { a la vez → negras → corcheas swing → anticipación. Si un escalón falla, repite el anterior. A 70. }
  \vspace #0.5
}
\score {
  << \new ChordNames \harmA
     \new PianoStaff << \new Staff \rhA \new Staff \lhA >> >>
  \layout { }
  \midi { \tempo 4 = 80 }
}

\markup \column {
  \vspace #1
  \line { \bold "Ejercicio B (lectura de cifrado, 4')" — shells en blancas con la izquierda. Nuevo: A7 (La-Sol). }
  \line { Cmaj7: Do-Mi · A7: La-Sol · Dm7: Re-Fa · G7: Sol-Fa · D7: Re-Fa sostenido. Busca el camino más corto. }
  \vspace #0.5
}
\score {
  << \new ChordNames \harmB
     \new Staff \with { \remove "Time_signature_engraver" } \barras >>
  \layout { }
}

\pageBreak
\markup \column {
  \line { \bold "Canción (7')" — «Deck the Halls» en swing. La izquierda es la misma del ejercicio A: blancas en 1 y 3. }
  \line { Los «fa-la-la» (compases 3, 11 y 15) son el escalón 3. Empieza a 80; el audio va a 120. }
  \vspace #0.5
}
\score {
  << \new ChordNames \harmC
     \new PianoStaff << \new Staff \rhC \new Staff \lhC >> >>
  \layout { }
  \midi { \tempo 4 = 120 }
}
