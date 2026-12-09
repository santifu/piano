\version "2.24.0"
\header {
  title = "Noche de paz"
  subtitle = "Sesión 16 · Clásico"
  composer = "F. X. Gruber (1818)"
  arranger = "arreglo sencillo en Do"
  tagline = ##f
}
#(set-global-staff-size 18)
\paper { #(set-paper-size "a4") indent = 0 }

% A: el acompañamiento en 6/8, solo izquierda
lhA = \fixed c {
  \clef bass \key c \major \time 6/8
  c4.-5 g-1 | c g | b,-5 f-1 | c g | \break
  c-5 a-1 | c g | b, f | <c g>2. \bar "|."
}

% B: lectura en 6/8 con corchea con puntillo y semicorchea
rhB = \fixed c' {
  \clef treble \key c \major \time 6/8
  c8.-1 d16-2 e8-3 e4. | d8. e16 f8-4 d4. | e4 g8-5 g4 e8 | d2. | \break
  c8. d16 e8 g8. f16 e8 | d4 e8 f4 d8 | e8. d16 c8 d8. e16 d8 | c2. \bar "|."
}

% Pieza: Noche de paz
rhC = \fixed c' {
  \clef treble \key c \major \time 6/8 \tempo "Tranquilo" 4. = 50
  g8.-3 a16-4 g8-3 e4.-1 | g8. a16 g8 e4. | d'4-5 d'8 b4.-3 | c'4-4 c'8 g4.-1 | \break
  a4-2 a8 c'8.-4 b16-3 a8-2 | g8.-3 a16-4 g8-3 e4.-1 |
  a4-2 a8 c'8.-4 b16-3 a8-2 | g8.-3 a16-4 g8-3 e4.-1 | \break
  d'4-3 d'8 f'8.-5 d'16-3 b8-1 | c'4.-2 e'4.-4 |
  c'8.-5 g16-3 e8-1 g8.-3 f16-2 d8-1 | c2.-1 \bar "|."
}
lhC = \fixed c {
  \clef bass \key c \major \time 6/8
  c4.-5 g-1 | c g | b,-5 f-1 | c g |
  c-5 a-1 | c g | c a | c g |
  b, f | c g | c b, | <c-5 g-1>2. \bar "|."
}

\markup \column {
  \line { \bold "Ejercicio A (técnica, 3')" — el acompañamiento de la pieza con la izquierda. En 6/8 hay dos pulsos }
  \line { por compás: cuenta «1-2-3, 4-5-6» y toca en el 1 y en el 4. Do-Sol, Si-Fa, Do-La: la mano casi no se mueve. }
  \vspace #0.5
}
\score {
  \new Staff \lhA
  \layout { }
  \midi { \tempo 4. = 50 }
}

\markup \column {
  \vspace #1
  \line { \bold "Ejercicio B (lectura, 4')" — ritmo nuevo: corchea con puntillo y semicorchea («laaarga-corta-corta»). }
  \line { Posición de Do. Primero solo palmas contando en voz alta; después, a 40 el pulso. }
  \vspace #0.5
}
\score {
  \new Staff \rhB
  \layout { }
  \midi { \tempo 4. = 50 }
}

\markup \column {
  \vspace #1
  \line { \bold "Pieza (7')" — manos separadas los compases 1–4, luego juntas. La derecha cambia de posición en los compases }
  \line { 3, 5, 6 y 9: prepara la mano durante la nota larga anterior. Empieza a 40; el audio va a 50. }
  \vspace #0.5
}
\score {
  \new PianoStaff << \new Staff \rhC \new Staff \lhC >>
  \layout { }
  \midi { \tempo 4. = 50 }
}
