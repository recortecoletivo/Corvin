# Trinta Corvins: guia de criação do jogo

25 de dezembro de 2026. Nome provisório.

**Trinta Corvins** é um jogo de ladrão em primeira pessoa numa cidade medieval murada. O combate é direcional e físico, o corpo é um ragdoll ativo e a tela é pixelada como a do Standard Procedures. O jogador começa sem teto em Corvemburgo, em 1438, e precisa de trinta moedas de ouro para dormir sob um telhado.

![Feira de Corvemburgo no projeto-base](imagens/d1.png)

## Como usar este guia

Este documento serve para qualquer pessoa ou IA entender o jogo inteiro sem ler a conversa que o originou.

1. Em caso de conflito, vale esta ordem: regras deste guia, depois `dados.json`, depois o código do projeto-base.
2. Os números de lugar, preço, recipiente, NPC, arma e rotina moram em `dados.json`. Não os copie para dentro do código: leia o arquivo.
3. O que está marcado como **testado** já rodou no projeto-base (three.js 0.186.1 e Rapier 0.21). Reaproveite antes de reescrever.
4. Unidade: 1 = 1 metro. Personagem de 1,75 m, porta de 1,95 m por 0,95 m, mesa de 0,75 m, assento de 0,45 m, degrau de 0,18 m.
5. Todo texto do jogo é em português do Brasil. Nomes de código podem ser em português ou inglês, mas não os dois no mesmo arquivo.

### Decisões que já foram tomadas

| Decisão | Motivo |
| --- | --- |
| Sacos de **nabo** no lugar de batata na missão da taberna | A batata só chegou à Europa no século XVI. Num jogo de 1438 ela quebraria o realismo |
| **Duas tabernas**: o Ganso Gordo é roubado, a Corda Frouxa vira a casa do jogador | Roubar a própria casa travaria a história. Assim a dona da Corda Frouxa ri do roubo do rival |
| 30 corvins por uma semana de quarto é caro **de propósito** | Uma cama comum custa 1 pena. Os 30 corvins compram um quarto sem nome no livro de hóspedes, porque o jogador herdou as dívidas do pai |
| O jogador não sai da cidade | Os dois portões e a muralha são o limite. A Vigília barra devedores na saída |
| Chute no **F**, interagir e comprar no **E**, furtar e roubar item no **Q** | Deixa o F livre para a luta, como pedido |

## Visão e pilares

A fantasia é simples: você não é um herói, é alguém com fome, dedos rápidos e um sobrenome que ninguém quer hospedar.

1. **O corpo é real.** Tudo tem peso. Você tropeça, cai, levanta, escorrega na escada e perde o equilíbrio com um chute bem dado.
2. **A arma só fere onde toca.** Não existe área de dano invisível. Se a lâmina passou a 3 cm do braço, passou.
3. **A cidade vive sem você.** O padeiro acorda às 2h, o juiz sai às 7h, a sentinela troca às 18h. Observar a rotina é a principal ferramenta do ladrão.
4. **Todo roubo é um plano.** Entrar, abrir, encher a mochila e sair são quatro problemas diferentes.
5. **Cada lugar tem um porquê.** Quem construiu, quem trabalha, o que guarda e onde esconde.

**O que faria o jogo falhar mesmo funcionando:** combate de clicar rápido, guarda que enxerga através da parede, cidade de cenário com portas pintadas, ouro fácil demais e humor de boneco mole quebrando a tensão. O ragdoll pode ser engraçado por acaso, nunca como piada programada.

### O que pegar de cada referência

| Referência | O que entra no jogo | O que fica de fora |
| --- | --- | --- |
| Standard Procedures | Corpo simulado com 17 segmentos, boneco no rodapé que mostra a postura, lista de comandos no canto, tela pixelada com pontilhado, cor forte e preto profundo, poeira em quadrados | Armas de fogo, multijogador, controle separado de cada mão |
| Exanima | Dano pela velocidade real do golpe, equilíbrio, arma que resvala | Câmera isométrica, curva de aprendizado punitiva |
| Kingdom Come: Deliverance 2 | Urbanismo, rotina de NPC, reputação, ofícios | Mundo rural, sistemas de sobrevivência longos |
| Skyrim | Gazua com ponto certo escondido | Portão que abre porque o nível subiu |
| GTA VI | Mochila que aparece na mão durante o saque, item recolhido um por um, mercadoria que só vira dinheiro no receptador | Saque direto para a carteira |
| Cenários low poly medievais | Tipos de estrada, cerca, horta, passarela de toras, luz quente na janela contra noite azul | Magia, brilho verde, exagero de desenho animado |
| Personagens low poly | Facetas grandes na roupa, armadura em camadas, tabardo, manga dobrada, barra rasgada, rosto expressivo | Proporção de boneco |

O Standard Procedures é de um desenvolvedor que se apresenta como usuário de Godot e marca o jogo com a etiqueta da engine. Ou seja, o visual e a física de referência já existem na engine sugerida aqui.

## Corpo, câmera e controles

### Ragdoll ativo (testado)

O corpo tem 17 partes rígidas, o mesmo número de segmentos que o boneco do HUD do Standard Procedures mostra: cabeça, peito, tórax, ventre, bacia e, de cada lado, braço, antebraço, mão, coxa, canela e pé. A malha visível é presa nessas partes, então o que a física faz é o que se vê.

- **Em pé:** uma mola segura a bacia a 0,97 m do chão. Cada parte persegue a pose da animação em velocidade angular e linear.
- **Pancada:** aplica impulso no ponto do toque, solta os músculos por um instante e tira equilíbrio.
- **Caído:** os músculos caem para 4% da força e tudo colide com tudo.
- **Levantar:** só funciona depois de 0,9 s no chão e leva cerca de 1,3 s. Passou em 40 de 40 quedas testadas, em 20 direções.

**Equilíbrio** vai de 0 a 100 e volta 24 pontos por segundo. Abaixo de 45 a pessoa cambaleia. Em 0, cai. Ferimento na perna reduz a recuperação. A sorte varia a perda em 20% para mais ou para menos, então ninguém sabe exatamente qual pancada derruba.

| Situação | Resultado |
| --- | --- |
| Golpe de espada no peito (45 N·s) | Balança e continua |
| Maça no peito (110 N·s) | Cambaleia e recupera |
| Alabarda na cabeça (150 N·s) | Cai |
| Correr de cara numa parede | Cai |

### Câmera

A câmera mora no crânio do ragdoll, com campo de visão vertical de 75°. Em pé ela segue o mouse e herda 4% da rotação do crânio. Cambaleando, 30%. Caído, 45%, e o jogador vê o próprio corpo estirado, como nas imagens de referência. Coloque uma opção para reduzir esse balanço, porque há quem enjoe.

Braços e mãos são os do corpo, nunca um modelo separado colado na câmera. A mão fecha quando segura algo e abre quando está vazia.

### Indicador de postura

Um boneco translúcido no centro inferior desenha os colisores reais do jogador. Se ele está agachado, o boneco agacha. Se está no chão, o boneco deita e muda para âmbar. Partes feridas ficam vermelhas. A barra embaixo é o fôlego. **Testado.**

### Controles

| Tecla | Ação |
| --- | --- |
| W A S D | Andar (2,0 m/s) |
| Shift | Correr (4,8 m/s) |
| Ctrl | Agachar (1,3 m/s) |
| Espaço | Pular; no chão, levantar |
| Botão esquerdo + arrastar | Armar o golpe em uma das 6 direções; soltar desfere |
| Botão direito + arrastar | Defender em uma das 6 direções |
| **F** | **Chutar** |
| R | Sacar a última arma usada ou guardar tudo e voltar ao modo pacífico |
| 1 e 2 | Arma do cinto e arma das costas |
| E | Interagir, falar, comprar; segurar no saque recolhe tudo |
| Q | Furtar bolso; na loja, roubar o item que está na mira |
| V | Olhar Atento: destaca nicho falso, rastro e bolsa por 3 s |
| L | Acender ou apagar a lanterna |
| G | Largar a mochila |
| Tab, M, J | Mochila, mapa, diário |

Com as mãos vazias, clicar entra no modo de punhos. O R tira do modo de punhos e devolve o modo pacífico.

## Combate direcional

### As seis direções (testado)

A roda no centro da tela tem seis setores: cima, cima-direita, direita, baixo, esquerda e cima-esquerda. O jogador segura o botão, arrasta para um lado e solta. A direção é o lado **de onde o golpe sai**. Baixo é sempre estocada.

- Zona morta de 24 pixels. Abaixo disso a direção não muda.
- Folga de 8° na fronteira entre setores, para a escolha não tremer.
- A arma já vai para a posição armada enquanto o botão está preso. Quem olha o adversário vê o golpe chegando.

### Defesa e aparo

O golpe que sai da direita do inimigo chega pela **esquerda da tela** do jogador. O jogador defende o lado que vê. No código isso exige espelhar a direção antes de comparar.

| Defesa | Condição | Efeito |
| --- | --- | --- |
| Aparo | Guarda certa colocada até 0,18 s antes do toque | Sem dano, arma do atacante é jogada para trás, 0,6 s de abertura |
| Bloqueio | Guarda certa há mais tempo | Sem dano de corte, passa 25% do impulso, gasta fôlego e condição da arma |
| Guarda errada | Qualquer outra | O golpe entra |

Os inimigos usam exatamente o mesmo sistema, com as mesmas direções. Um vigia novo escolhe a guarda certa em 35% das vezes, um sargento em 60% e um Capa Negra em 80%. O tempo de reação deles é de 0,45 s, 0,32 s e 0,22 s.

### Peso e curva do golpe (testado)

A velocidade não vem de uma curva desenhada. O músculo aplica torque numa inércia que soma braço e arma, então a arma pesada demora a sair e demora a parar.

| Arma | Peso | Lugar | Tipo | Ataque | Ponta | Dano | Preço | Nota |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Faca de cozinha | 0,18 kg | cinto | perfuração (estocada) | 0,15 s | 8,5 m/s | 15 | 4 p | Todo mundo tem uma; ninguém repara |
| Adaga de rondel | 0,35 kg | cinto | perfuração (estocada) | 0,15 s | 8,2 m/s | 22 | 2,8 c | Feita para achar a fresta da armadura |
| Porrete | 0,9 kg | cinto | contusão | 0,36 s | 13,8 m/s | 21 | 3 p | Derruba sem matar; pena menor se for pego |
| Maça de flanges | 1,35 kg | cinto | contusão | 0,47 s | 11,2 m/s | 30 | 9,5 c | Amassa placa; arma de sargento |
| Martelo de guerra | 1,2 kg | cinto | contusão | 0,46 s | 11,8 m/s | 28 | 11 c | Bico do outro lado perfura |
| Machado de mão | 1,1 kg | cinto | corte | 0,42 s | 11,8 m/s | 24 | 2,2 c | Ferramenta de carpinteiro; fácil de explicar |
| Terçado | 1,2 kg | cinto | corte | 0,37 s | 16,2 m/s | 28 | 6 c | Lâmina larga de quem não é nobre |
| Espada de armar | 1,1 kg | cinto | corte | 0,34 s | 18,7 m/s | 35 | 18 c | Privilégio de cidadão; sem licença, é crime à vista |
| Mangual | 1,6 kg | costas | contusão | 0,58 s | 10,5 m/s | 26 | 7 c | A bola passa por cima da guarda alta |
| Espada longa | 1,5 kg | costas | corte | 0,3 s | 23,4 m/s | 59 | 32 c | Mão e meia; a melhor defesa do jogo |
| Bastão | 1,3 kg | costas | contusão | 0,39 s | 23,2 m/s | 28 | 2 p | Legal em qualquer rua |
| Lança | 1,9 kg | costas | perfuração (estocada) | 0,17 s | 7,3 m/s | 29 | 4 c | Mantém distância; inútil em corredor |
| Alabarda | 2,7 kg | costas | corte | 0,66 s | 14,8 m/s | 61 | 15 c | Arma da Vigília no portão; engancha e derruba |

A velocidade é a da ponta no pico, com fôlego cheio. O dano é o do pico no peito sem armadura.

### Contato

A cada quadro o jogo repete a pose da arma a cada 4 cm entre a posição anterior e a atual e lança um raio da base à ponta. Checando só uma vez por quadro, o teste perdeu 58% dos golpes num braço. Com a varredura, acertou 200 de 200.

Dano = base da arma × (velocidade no ponto do toque)^1,3 × zona × (1 − proteção) × condição. Zonas: cabeça 2,2; ventre 1,1; peito e tórax 1,0; coxa 0,7; braço 0,6; canela, antebraço 0,5; mão 0,4. Ao tocar carne a arma perde 80% da velocidade. Ao tocar parede, solta faísca, faz barulho de 12 m e abre a guarda.

### Chute (testado)

O chute existe para tirar o oponente do equilíbrio. O joelho sobe em 0,15 s, a perna estica em 0,10 s e o quadril entra junto. O pé físico precisa tocar. Alcance de cerca de 1,1 m.

| | Chance de cair com a mesma pancada |
| --- | --- |
| Pessoa parada | 41% |
| Quem está chutando | 29% (cerca de 30% menor) |
| Quem está levando o chute | 53% (cerca de 30% maior) |

Medição com pancadas de 90 a 250 N·s. Os multiplicadores internos são 0,90 e 1,12 sobre a perda de equilíbrio, porque aplicar 0,70 e 1,30 direto levaria a chance de quem chuta para perto de zero.

Regras que deixam o chute interessante:

- Um chute limpo num oponente inteiro tira cerca de 60 pontos de equilíbrio e faz cambalear. Se ele já estava desequilibrado, cai.
- Mirar para baixo chuta a perna, que desequilibra 50% mais. Mirar reto chuta a barriga e empurra.
- Quebra a guarda: arma levantada não segura um pé. O alvo perde a defesa por 0,6 s.
- Devolve 28% do empurrão para quem chutou. Contra parede, 45%.
- Chutar o ar tira 16 de equilíbrio de quem errou. Custa 18% do fôlego e tem 0,45 s de espera.
- Funciona no mundo: derruba banco, barril e braseiro, empurra gente escada abaixo e arromba porta simples em 3 chutes, com barulho de 18 m.
- Os inimigos também chutam, principalmente quando o jogador fica preso no bloqueio.

### Armadura e classe de peso

| Peça | Classe | Corte | Perfuração | Contusão | Peso | Preço | Nota |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Coifa de linho acolchoada | LEVE | 10% | 5% | 20% | 0,3 kg | 6 p | Vai por baixo de tudo; sozinha já amortece porrete |
| Gambeson | LEVE | 35% | 20% | 35% | 3 kg | 4,5 c | Vinte camadas de linho; a armadura de quem não tem armadura |
| Gibão de couro fervido | MÉDIA | 45% | 30% | 30% | 4,5 kg | 8 c | Range ao agachar |
| Camisão de malha | MÉDIA | 70% | 45% | 15% | 9 kg | 22 c | Tilinta; corta bem o corte e mal a pancada |
| Chapéu de ferro | MÉDIA | 70% | 55% | 45% | 1,6 kg | 7 c | Aba larga; o capacete da Vigília |
| Luvas de malha | MÉDIA | 60% | 35% | 15% | 0,8 kg | 5 c | Atrapalham gazua: tolerância cai 15% |
| Peitoral de placa | PESADA | 90% | 75% | 45% | 8 kg | 42 c | Só se compra com licença ou sem perguntas |
| Bacinete com viseira | PESADA | 92% | 80% | 50% | 3 kg | 30 c | Viseira baixa: campo de visão cai para 60° |
| Grevas e coxotes | PESADA | 88% | 70% | 45% | 5 kg | 24 c | O passo mais barulhento do jogo |

A classe do conjunto é a da peça mais pesada vestida no torso ou nas pernas. Ela muda ruído, fôlego e velocidade: LEVE 100%, MÉDIA 95%, PESADA 86% da velocidade.

### Arremesso e tiro

| Arma | Modo | Dano | Nota |
| --- | --- | --- | --- |
| Pedra ou pote | arremesso | 18 | Distrai: som a 15 m no ponto da queda |
| Faca de arremesso | arremesso | 22 | 10 a 12 m; gira meia volta por 3 m |
| Funda | arremesso | 45 | Barata e silenciosa; difícil de mirar |
| Arco de caça | puxar e segurar | 48 | Puxada de 1,1 s; o braço treme depois de 3 s |
| Besta leve | mirar e disparar | 62 | Recarga de 5,5 s com o pé no estribo; atravessa malha |

Projétil é corpo físico com gravidade e usa a mesma tabela de zonas. Arco gasta fôlego enquanto está puxado.

### Carregar armas

Só cabem duas: uma no cinto e uma nas costas. As duas aparecem no corpo do jogador e dos NPCs. Alabarda, lança, bastão, mangual e espada longa só vão nas costas. Andar com arma à vista sem licença levanta suspeita nos bairros ricos.

## Furtividade, bolsos e fechaduras

### Visão

Cada guarda ou testemunha acumula suspeita de 0 a 100. A conta multiplica distância, ângulo, luz, movimento e postura.

| Situação | Tempo até ser descoberto |
| --- | --- |
| De dia, andando, 5 m à frente | 0,8 s |
| De dia, andando, 15 m à frente | 1,7 s |
| Sob uma tocha, em pé, 5 m à frente | 2,2 s |
| Sob uma tocha, agachado, 5 m à frente | 4,1 s |
| Beco à noite, agachado, 5 m à frente | 18 s |

O alcance vai de 6 m no escuro a 28 m ao sol. O ângulo conta inteiro até 30°, 45% até 60°, 12% até 95° e zero atrás. Parede e pessoa bloqueiam a linha de visão. O sistema é o mesmo em todo lugar: nenhum local tem regra própria de detecção.

### Ruído

Raio do ruído = passo × classe da armadura × piso × 0,5 por parede no caminho.

| Fator | Valores |
| --- | --- |
| Passo | agachado 2 m, andando 5 m, correndo 11 m |
| Classe | LEVE 0,7; MÉDIA 1,0; PESADA 1,6 |
| Piso | palha 0,5; terra 0,8; pedra 1,0; madeira 1,25; cascalho 1,4 |

Agachado de roupa leve na palha o som morre em 0,7 m. Correndo de armadura pesada na pedra ele chega a 17,6 m. O HUD mostra a onda do ruído no canto inferior esquerdo, no lugar onde o Standard Procedures mostra a voz.

### Furtar bolsos

1. Agachar e chegar por trás, a até 1 m, fora do cone de 95°.
2. Segurar Q. A mão entra no quadro e a câmera aproxima da bolsa, que é um objeto real pendurado no cinto.
3. Um anel gira. O jogador solta quando o ponteiro passa pela faixa clara. A faixa encolhe com a dificuldade do alvo e cresce com a prática.
4. Dá para tirar uma coisa por vez: bolsa, chave, anel, carta. Cada item a mais deixa a faixa menor.
5. Errou de leve: a pessoa vira, desconfia e guarda a bolsa por um dia. Errou feio: grita.

| Quem | Bolsa | Presença nas ruas |
| --- | --- | --- |
| Povo | 0,3 a 1,2 c | 62% |
| Ofício | 0,8 a 3,0 c | 26% |
| Rico | 4,0 a 15,0 c | 6% |
| Nobre | 8,0 a 26,0 c | 3% |
| Guarda | 0,5 a 3,0 c | 3% |

Quanto mais rico, mais difícil: nobre anda com guarda pessoal, comerciante leva a mão ao cinto em multidão, e guarda procurado por furto reconhece o rosto.

### Gazua

A gazua gira de −90° a 90° com o mouse. O ponto certo é escondido. Segurar D força o trinco: quanto mais perto do ponto, mais ele gira antes de travar. Forçar travado gasta a gazua, e o desgaste não volta.

| Fechadura | Folga do ponto | Aguenta forçar | Teste com jogador atento | Onde |
| --- | --- | --- | --- | --- |
| Simples | 14° | 1,6 s | 3 s, quase nenhuma gazua | Casa pobre, arca da taberna |
| Boa | 10° | 1,2 s | 4 s, 0,3 gazua | Loja, quarto |
| Forte | 6,5° | 0,9 s | 5 s, 0,8 gazua | Escritório, arsenal |
| Mestra | 4° | 0,65 s | 6 s, 1,8 gazua | Solar, ourives |
| Real | 2,5° | 0,45 s | 7 s, 3,6 gazuas | Banco Ferrante, Moeda, castelo |

Porta acompanha o valor do que protege: casa pobre tem trinco simples, banco tem fechadura real. Taberna e estalagem só deixam aberta a porta da frente. Quebrar uma gazua faz ruído de 3 m.

## Crime, testemunhas e Vigília

O lema da cidade é "O corvo viu". São Meinrado, o padroeiro, foi assassinado e, segundo a lenda, dois corvos perseguiram os culpados até a justiça. Por isso os guardas são a **Vigília do Corvo**, e por isso o sistema de testemunhas é o coração do jogo.

1. Todo crime cria um **evento** com lugar, hora, tipo e descrição do suspeito: rosto visível ou não, roupa, arma, mochila.
2. O evento fica quente por **60 segundos**. Guarda a até 45 m que vê, ouve ou é avisado vai ao local e inspeciona.
3. Quem viu decide: povo foge, criança corre mais, comerciante grita, nobre manda o guarda pessoal, mendigo cobra para esquecer.
4. A testemunha corre pela malha de ruas até o guarda mais próximo e leva 3 s para contar. O jogador pode alcançar, subornar, ameaçar ou derrubar.
5. Passados os 60 s sem denúncia, o rastro esfria. Mas arca aberta, corpo no chão e fechadura quebrada geram um novo evento quando alguém encontra.

| Penas no cartaz | Quem procura | Como baixa |
| --- | --- | --- |
| 1, suspeito | O guarda que viu | Trocar de roupa ou 1 dia escondido |
| 2, procurado | A ronda do bairro | Pagar 5 corvins no Paço ou trocar roupa e dormir 2 noites |
| 3, caçado | Toda a Vigília, com cães | Suborno, santuário em São Dimas por 1 noite ou sumir por 4 dias |
| 4, marcado para a forca | Capas Negras | Só por missão |

Preso, o jogador escolhe entre pagar, cumprir pena na Gaiola (perde o saque marcado e alguns dias), resistir ou fugir. A cela tem um ralo que dá no canal.

**Toque de recolher:** às 21h o sino toca. Depois disso, andar sem lanterna acesa é suspeito. Com lanterna o jogador está dentro da lei e iluminado. É uma escolha a cada esquina.

**Patrulha:** comércio rico e prédio militar têm guarda de porta, guarda de perímetro e, quando há dono importante, guarda pessoal. Civil que sabe lutar não patrulha.

## Saque, mochila e economia

### Moeda

O **corvim** é uma moeda fictícia de ouro com um corvo gravado. O nome segue a lógica do florim, que vem da flor de Florença. 1 corvim = 10 penas de prata = 100 farpas de cobre. A divisão real da época era por 12 e por 20. Aqui ela é decimal para o jogador não precisar de papel.

Um diarista ganha 2 a 3 penas por dia. Trinta corvins são mais de cem dias de trabalho honesto, e é por isso que o protagonista ri da ideia.

### Mochila à moda GTA VI

1. O jogador anda normal, sem mochila na mão.
2. Ao abrir um recipiente, a mochila vem para a mão esquerda, a câmera inclina e o interior aparece com os objetos físicos.
3. Mirar destaca um item e mostra nome, valor estimado, peso e volume. E recolhe: a mão direita pega, leva até a boca da mochila e solta. Leva de 0,35 s (moeda) a 1,2 s (tapeçaria).
4. Segurar E recolhe tudo, na ordem do maior valor por litro.
5. O que não couber fica. O recipiente guarda o estado e a tampa aberta vira prova.
6. Acima de 70% da capacidade a mochila faz 25% mais ruído e tira 10% da velocidade. O volume nas costas cresce em três tamanhos.
7. G larga a mochila. Ela continua no mundo e pode ser recuperada, ou achada pela Vigília.

| Mochila | Litros | Quilos | Preço |
| --- | --- | --- | --- |
| De estopa | 12 | 10 | começa com ela |
| De couro | 20 | 16 | 25 c |
| De mensageiro | 30 | 22 | 70 c |
| De saqueador | 42 | 30 | 160 c |
| De mestre, com fundo falso que passa em revista | 42 | 30 | 300 c |

A mochila nunca quebra. Quem melhora é a alfaiate Odila.

### Recipientes de época

Todo lugar tem baús, cofres e esconderijos coerentes com quem mora ali. A lista completa está na parte de dados.

| Recipiente | O que é | Abrir | Ruído | Vagas |
| --- | --- | --- | --- | --- |
| Arca de tábua | Baú de pinho do pé da cama; tampa range | 1,2 s | 4 m | 6 |
| Arca ferrada | Carvalho com cintas de ferro; o cadeado fica pendurado | 1,8 s | 6 m | 8 |
| Burra | Cofre de ferro com vários trincos numa tampa só; pregado no chão | 3,0 s | 9 m | 10 |
| Cofre de três chaves | Três fechaduras, três donos; padrão de guilda, igreja e banco | 4,0 s | 9 m | 12 |
| Cofrinho de toucador | Caixa pequena de osso ou couro; dá para levar fechada e abrir em casa | 0,8 s | 2 m | 3 |
| Gaveta | Rara: só em botica, sacristia e escrivaninha rica | 0,6 s | 2 m | 2 |
| Escrivaninha | Tampo inclinado com escaninhos; às vezes tem fundo falso | 1,0 s | 3 m | 4 |
| Armário de parede | Nicho com porta de madeira embutido na alvenaria | 1,0 s | 3 m | 5 |
| Saco ou tulha | Grão, nabo, farinha; é preciso revirar | 1,5 s | 3 m | 3 |
| Barril | Líquido ou salga; escondem coisa no fundo | 2,0 s | 6 m | 2 |
| Pote de barro | Quebra se cair e o ruído vai a 14 m | 0,5 s | 2 m | 1 |
| Colchão de palha | O banco de quem não tem banco | 1,6 s | 2 m | 1 |
| Nicho falso | Tijolo ou tábua solta; só aparece com o Olhar Atento | 1,4 s | 3 m | 3 |
| Bancada ou prateleira | Mercadoria exposta; vê-se a falta na hora | 0,0 s | 1 m | 6 |
| Caixa de esmolas | Tronco escavado com fenda e cintas de ferro | 2,0 s | 7 m | 1 |
| Nicho de relicário | Grade dourada atrás do altar | 2,5 s | 6 m | 2 |
| Varal ou cabide | Roupa para vender ou para se disfarçar | 0,4 s | 1 m | 3 |

### O que se rouba em cada tipo de lugar

| Lugar | À vista | Trancado | Escondido | Na pessoa |
| --- | --- | --- | --- | --- |
| Feira | Pano, especiaria, faca, louça | Baú do comerciante de especiaria | Moeda sob a banca | Bolsa do freguês distraído |
| Taberna e cervejaria | Caneca, comida, vinho | Arca do dono | Colchão do ajudante | Bolsa de bêbado |
| Forja | Armas e armaduras na parede | Arca de moedas | Aço bom no fundo do carvão | Chave da loja |
| Alfaiataria | Roupa, luva, rolo de pano | Seda na arca do quarto | Moeda no dedal | Broche da cliente |
| Botica | Açúcar, ervas | Gavetas de especiaria, triaga | Esponja soporífera | Receita assinada |
| Ourives | Anel, broche, colher de prata | Burra com pedra e corrente | Lingote sob a forja | Anel do mestre |
| Banco | Balança, moeda na mesa | Cofre de três chaves | Colchão do banqueiro | Uma das três chaves |
| Solar nobre | Castiçal, tapeçaria, vidro | Burra do escritório, cofrinho da senhora | Atrás da viga, na adega | Joia, sinete, carta |
| Igreja | Vela, incenso | Caixa de esmolas, sacristia | Atrás do santo | Quase nada |
| Quartel | Capa, dado viciado | Arsenal, depósito de provas | Bota do capitão | Chave da cela |
| Castelo | Tapeçaria, prataria | Tesouro, câmara do rei | Torre velha | Passe assinado |

Regra geral: item comum em lugar comum, item raro só onde alguém rico teria motivo para guardá-lo. Item com brasão ou marca de oficina é **marcado**: comerciante honesto não compra, só o receptador.

### Receptação

Viúva Grete compra depois das 20h, com três batidas na porta. Paga 45% do valor no começo e chega a 65% com confiança. Moeda vale sempre 100%. O metal foi calibrado pelo peso: um lingote de prata de 2,5 kg vale 65 corvins e um de ouro de 1 kg vale 280.

### Loja e roubo no mesmo balcão

Nas forjas, na alfaiataria e na botica a mercadoria fica exposta de verdade, no cavalete, no gancho ou no manequim. Ao mirar a peça aparece um cartão:

> **Espada de armar** · 21 corvins e 6 penas · condição 100
> Dano de corte 35 · 1,1 kg · cinto
> [E] Comprar · [Q] Roubar

Comprar abre a confirmação com o mestre a menos de 6 m. Roubar tira a peça do suporte, o suporte vazio vira prova e o mestre percebe na próxima passada. A Forja dos Três Martelos cobra 20% acima da tabela e não compra usado. O Coxo cobra 15% abaixo, compra usado por 30% e não pergunta de onde veio.

| Loja | Preço | Mercadoria e onde fica |
| --- | --- | --- |
| Forja dos Três Martelos | tabela +20% | Espada de armar (2, cavalete de parede); Espada longa (1, cavalete de parede, atrás do balcão); Adaga de rondel (3, bancada); Maça de flanges (2, gancho); Martelo de guerra (1, gancho); Alabarda (2, suporte de chão); Peitoral de placa (1, manequim de vime); Camisão de malha (2, vara horizontal); Bacinete com viseira (1, manequim de vime); Chapéu de ferro (3, prateleira); Grevas e coxotes (1, manequim de vime) |
| Forja do Coxo | tabela −15% | Machado de mão (2, parede); Terçado (1, parede); Porrete (3, barril); Mangual (1, gancho); Lança (2, barril); Chapéu de ferro (1, pilha de sucata); Gibão de couro fervido (1, gancho) |
| Agulha & Dedal | tabela | Coifa de linho acolchoada (3, prateleira); Gambeson (2, manequim de vime); Capa de lã (3, varal); Camisa de linho (4, prateleira); Luvas de pelica (2, gaveta); Gibão de veludo (1, manequim de vime) |
| Botica do Grifo Verde | tabela | Unguento de feridas (5, prateleira); Triaga em pote (2, prateleira alta); Esponja soporífera (2, só pedindo em voz baixa) |

### Condição

Armas e roupas têm condição de 0 a 100. Bloquear, bater em placa, cair e tomar corte gastam. Abaixo de 40 a arma perde até 40% do dano e a armadura protege menos. Em 0 quebra. Ferreiro restaura metal, alfaiate restaura pano e couro. O preço é 25% do valor vezes o que falta de condição.

### Ritmo do dinheiro

A simulação de 4 mil partidas iniciais, com furtos e a missão da taberna, chega aos 30 corvins em **38 minutos** na mediana e em até 45 minutos em 90% dos casos. São cerca de 19 bolsos, com metade do dinheiro vindo do baú do Ganso Gordo.

| Nível | Lugar | Rende |
| --- | --- | --- |
| 6 | Castelo de Corvemburgo | 973 a 1091 c |
| 6 | Banco Ferrante | 540 a 756 c |
| 6 | Casa da Moeda | 436 a 618 c |
| 5 | Casa Holtz & Irmãos | 219 a 299 c |
| 5 | A Pega Dourada | 171 a 215 c |
| 5 | Solar Adlerstein | 158 a 223 c |
| 5 | Catedral de São Meinrado | 111 a 156 c |
| 5 | Quartel da Vigília e a Gaiola | 79 a 125 c |
| 4 | Casa do Juiz Eberhardt | 80 a 98 c |
| 4 | Solar Montferrer | 69 a 87 c |
| 3 | Forja dos Três Martelos | 60 a 80 c |
| 4 | Paço Municipal | 52 a 79 c |
| 4 | Solar Valcroix | 52 a 70 c |
| 3 | Estalagem da Ponte | 29 a 42 c |
| 3 | Botica do Grifo Verde | 28 a 37 c |
| 2 | Taberna do Ganso Gordo | 26 a 32 c |
| 3 | Armazém da Alfândega | 19 a 28 c |
| 3 | Casa da Guilda dos Tecelões | 17 a 26 c |
| 3 | Convento e Hospital de Santa Clara | 20 a 20 c |
| 2 | Agulha & Dedal | 12 a 16 c |
| 2 | Casa de Banhos da Lua | 11 a 15 c |
| 1 | Cocheira de Anselmo | 12 a 13 c |
| 2 | Velas da Viúva Grete | 10 a 14 c |
| 2 | Adega do Cego | 7 a 12 c |

A coluna é o que sobra depois de vender tudo por 45%. Se o jogador limpa um lugar, ele se recompõe em 5 a 10 dias, com fechadura melhor e um guarda a mais.

O aluguel da Corda Frouxa é de 30 corvins por semana de jogo, que dura 5 h 36 min com o dia de 48 minutos. Atrasou, Brida tranca a porta. O baú fica guardado, com multa de 5 corvins.

## A cidade

Corvemburgo cresceu em volta de um rochedo com castelo, uma mina de prata a oeste e uma ponte a leste. A estrada que liga as duas virou a rua principal, e onde ela se alargou nasceu a praça.

![Mapa do jogo completo](imagens/mapa-completo.png)

O mapa completo tem 1.000 m por 725 m dentro dos muros, 58 hectares, muralha de 2,8 km e cerca de 2.400 casas. Não achei uma medida oficial do Kuttenberg de Kingdom Come 2. Se a meta é ser maior, meça a cidade dentro do jogo antes de fechar este número. O protótipo usa a mesma planta em metade da distância, com prédios e ruas em tamanho real: 500 m por 362 m e 586 casas.

### Por que cada coisa está onde está

- O **canal** entra limpo a noroeste, move o moinho, corta a praça e sai sujo a sudeste. Por isso o curtume, os banhos e os pobres ficam no fim dele. É a lógica das cidades reais, que empurravam o curtidor para perto da água e longe das casas.
- O **castelo** fica no canto mais alto, encostado na muralha, com saída própria.
- As **forjas** ficam perto do portão das minas, com água ao lado por causa do fogo.
- **Estalagem, estrebaria e alfândega** ficam no portão da ponte, onde chega a carroça.
- A **praça** junta feira, bancos, tribunal e tabernas respeitáveis. Vendedor do mesmo ramo fica lado a lado.
- As ruas seguem o caminho antigo e por isso são curvas. O fundo dos lotes tem horta, poço e galinheiro.

### Tipos de estrada

| Tipo | Largura | Piso | Detalhe |
| --- | --- | --- | --- |
| Rua principal | 7 a 8 m | Pedra irregular gasta | Sulco de carroça, canaleta central, poste a cada 15 a 26 m |
| Rua de bairro | 4,6 a 5 m | Cascalho claro; terra e lama na Baixa | Degrau na porta, objetos na fachada |
| Viela | 2,8 m | Terra e lama | Trechos de toras meio enterradas na lama da Baixa, varal entre janelas |
| Ronda da muralha | 3 a 5 m | Terra batida | Só guardas e ladrões |
| Ponte do canal | Igual à da rua | Pedra com guarda-corpo | Embaixo dá para se esconder |

### Identidade dos bairros

**Cimo do Corvo** (inspirado em Praga (Hradčany) e Carcassonne)

- Rua: Rampa de pedra larga com sulco de carroça, muro dos dois lados.
- Parede e telhado: Pedra aparelhada, sem enxaimel; janelas estreitas com grade. Ardósia escura.
- Luz: Braseiro de ferro a cada 15 m, mesmo de madrugada.
- Objetos: Bandeiras com o corvo, guaritas, correntes, estátuas de São Meinrado.
- Som e cheiro: Passo de tropa, corneta, corvos. Fumaça fria e cavalo.

**Bairro Alto** (inspirado em Nuremberg (casas patrícias) e Siena)

- Rua: 4,6 m, calçada inteira, limpa toda manhã, sem esgoto a céu aberto.
- Parede e telhado: Reboco claro pintado, brasões, vigas entalhadas, térreo de pedra lavrada. Telha vermelha nova, chaminés altas, cata-vento.
- Luz: Lampião de vidro na porta de cada solar.
- Objetos: Fonte dos Dois Corvos, vasos com alecrim, bancos de pedra, argolas de bronze para cavalo.
- Som e cheiro: Água da fonte, sino pequeno, alaúde por trás de janela. Lavanda e lenha boa.

**Praça do Mercado** (inspirado em Hauptmarkt de Nuremberg e Rynek de Cracóvia)

- Rua: Praça de 64 x 39 m e rua principal de 7 m, calçada gasta e cheia de palha de embalagem.
- Parede e telhado: Térreo aberto com janela-balcão, três ou quatro andares apertados. Telha vermelha, águas-furtadas com polia.
- Luz: Tochas nas arcadas; escuro no miolo depois do sino.
- Objetos: 16 barracas com toldo, pelourinho, cruz do mercado, medida de vara no Paço, carroças, galinhas.
- Som e cheiro: Pregão, moeda na mesa de câmbio, sino Irmtraud rachado. Pão, peixe seco, pimenta.

**Terras de São Meinrado** (inspirado em Regensburg e Kutná Hora (Santa Bárbara em obras))

- Rua: Cascalho claro, muros de jardim.
- Parede e telhado: Pedra e reboco branco, contrafortes. Telha e ardósia.
- Luz: Velas em nicho de santo.
- Objetos: Andaimes, guindaste de roda, blocos numerados, ervas secando.
- Som e cheiro: Canto, martelo de canteiro, sinos. Incenso e pó de pedra.

**Rua dos Martelos** (inspirado em Rothenburg e Goslar)

- Rua: Cascalho preto de carvão, canaletas.
- Parede e telhado: Enxaimel escuro de fuligem, portas largas de oficina abertas para a rua. Telha com fuligem, chaminés grossas.
- Luz: Brilho de forja, faísca.
- Objetos: Bigornas na calçada, pilhas de carvão, rodas quebradas, placas de ofício penduradas.
- Som e cheiro: Martelo em três ritmos, fole, serra. Carvão, ferro quente, malte.

**Portão da Ponte** (inspirado em Lübeck e Bruges (bairro de mercadores))

- Rua: Larga para carroça, esterco, sulcos com água.
- Parede e telhado: Armazéns altos com portas empilhadas e polia, estalagens com galeria. Telha alta em degrau.
- Luz: Lampião de carroça, lanterna da alfândega.
- Objetos: Fardos, barris, cochos, balança romana, cavalos amarrados.
- Som e cheiro: Casco, chicote, três línguas ao mesmo tempo. Cavalo e rio.

**Baixa do Curtume** (inspirado em Shambles de York e Paris do Pátio dos Milagres)

- Rua: 2,8 a 4,6 m, terra e lama, poças, varal cruzando de janela a janela.
- Parede e telhado: Reboco caído, vigas tortas, remendo de tábua, um ou dois andares. Palha escura e tábua, com musgo.
- Luz: Quase nenhuma: brasa, vela atrás de trapo, porta de taberna.
- Objetos: Largo das Canecas com 3 tabernas, poço de balde, lixo, porcos soltos, mendigos.
- Som e cheiro: Riso, briga, tosse, porco. Curtume, cerveja azeda, sebo.

### Decoração com regra

A decoração nasce de regra, nunca de sorteio puro: densidade por bairro, cerca própria, nada em cima de porta, rua ou caminho de NPC.

| Bairro | Cerca | Objetos na fachada | Luz |
| --- | --- | --- | --- |
| Cimo do Corvo | Muro de pedra | Estandarte, braseiro | Braseiro a cada 16 m |
| Bairro Alto | Sebe viva | Vaso, banco de pedra, trepadeira | Lampião a cada 15 m |
| Praça do Mercado | Ripado | Caixote, barril, saco, cesto | Lampião a cada 20 m |
| Terras de São Meinrado | Muro de pedra | Bloco de obra, trepadeira | Nicho de santo a cada 26 m |
| Rua dos Martelos | Rústica de travessa | Lenha, carvão, roda | Lampião a cada 26 m |
| Portão da Ponte | Rústica de travessa | Fardo, barril, cocho, feno, carroça | Lampião a cada 22 m |
| Baixa do Curtume | Pau a pique torto | Lixo, balde, esteira | Nenhuma |

### Marcos

- **Fonte dos Dois Corvos**, no Bairro Alto: bacia de doze lados com agulha gótica e dois corvos de ferro. A forma mistura duas fontes reais: a Schöner Brunnen de Nuremberg, feita entre 1385 e 1396, e a fonte de pedra de Kutná Hora, de doze lados. A de Kutná Hora é de 1495, então aqui ela é uma licença de 57 anos.
- **Feira da Praça**: 16 barracas com toldo, agrupadas por ramo, das 6h às 16h, com pelourinho no meio.
- **Largo das Canecas**, na Baixa: três tabernas em volta de um poço de balde.
- **Sino Irmtraud**, no Paço: rachou no dia dos vinte e nove enforcamentos.

### Rotina da cidade

O dia dura 48 minutos (2 minutos por hora). No protótipo, 24.

| Hora | O que acontece |
| --- | --- |
| 2h | Padaria acende o forno |
| 5h | Sino, portões abrem, lampiões apagam |
| 6h | Troca da Vigília, feira monta |
| 8h | Lojas abrem |
| 12h | Almoço, praça cheia, melhor hora para bolsos |
| 16h | Feira desmonta, tabernas enchem |
| 18h | Troca da Vigília, lampiões acendem, 3 minutos de rua sem guarda |
| 21h | Toque de recolher, portões fecham |
| 23h | Só a Corda Frouxa, o Barril Furado e o crime |

São 70 NPCs com nome, casa, trabalho e rotina. O resto da população é gerado por bairro: a Baixa tem 82% de povo e quase nenhum guarda, o Bairro Alto tem 38% de ricos e nobres. Perto do jogador a pessoa é simulada inteira. Longe, só a posição na rotina avança.

## História

### O passado

Em 1419 trinta ladrões entraram na Casa da Moeda numa noite de neblina. Chamavam-se **os Trinta** e cada um carregava um corvim cunhado com defeito, com o corvo sem olho. Alguém os vendeu. Vinte e nove foram enforcados numa manhã. O bando tinha um chaveiro que abria qualquer coisa: **Rolf Kessler**, pai do jogador.

Rolf escapou porque Lorde Konrad Adlerstein o escondeu como criado. Não foi bondade: Konrad tinha financiado o roubo e queria o chaveiro calado e por perto. Rolf serviu dezenove anos e morreu em outubro de 1438, de uma tosse que ninguém tratou.

O único outro sobrevivente é **Anselmo Dois-Dedos**, que perdeu três dedos em vez do pescoço. Ele nunca explicou o motivo. A verdade sai aos poucos: foi Anselmo quem entregou o bando, por **trinta corvins**. Ele ajuda o filho de Rolf por culpa.

O número 30 aparece três vezes: o preço do quarto, o tamanho do bando e o preço da traição.

### Missões principais

**Prólogo. O enterro de um criado.** Cemitério dos indigentes, chuva. O mordomo Hartmut cobra a palha do colchão do morto e avisa que as dívidas passam para o filho. O jogador recebe 6 penas e acorda no Arco dos Mendigos. Ensina a andar, agachar, falar.

**1. O velho sem dedos.** Tia Caneca manda procurar Anselmo na cocheira.

> **Anselmo:** Você tem as mãos do Rolf. Ele nunca te contou, contou?
> **Jogador:** Contou o quê? Meu pai lavava cavalo.
> **Anselmo:** Lavava. E antes disso abria portas. Sinto muito por ele, garoto. De verdade.
> **Anselmo:** Preciso de uma mão. As minhas... estão incompletas. Alguém de confiança. Você come hoje, pelo menos.

**2. Mãos leves.** Juntar 10 corvins em bolsos. Tutorial de furto na feira, com três alvos marcados por dificuldade. Anselmo fica com 3, devolve 7 e dá três gazuas.

**3. O baú do Ganso.** O Ganso Gordo esconde do fisco uma arca ferrada no fundo da cozinha, atrás dos sacos de nabo. Tutorial de luz, ruído e gazua. Emil dorme na despensa. A arca tem 16 corvins e uma caneca de prata. Anselmo fica com 4 corvins.

**4. Trinta corvins.** Quando o jogador soma 30 corvins, por qualquer caminho, a missão avança sozinha e marca a Corda Frouxa. Brida conta as moedas, não pergunta o nome e entrega a chave.

> **Brida:** Trinta. Aqui não tem livro, não tem nome e não tem café. Se a Vigília perguntar, você é meu sobrinho. Tenho onze sobrinhos.

O quarto tem cama, baú, rack para quatro armas e janela para o telhado.

**5. Três batidas.** Apresenta Grete, a receptação e a primeira mochila de Odila.

**6. A Cova.** Luta de punhos no porão da taberna, contra Kasimir. Ensina direção, guarda, aparo e chute.

**7. Ferro alheio.** Roubar uma espada da Forja dos Três Martelos ou comprá-la. Primeira vez que o jogo oferece os dois caminhos no mesmo objeto.

**8. A Pega Dourada.** Joalheria pela claraboia. Primeiro lugar com guarda fixo.

**9. O quarto do criado.** Solar Adlerstein. Atrás da viga do sótão está o corvim sem olho de Rolf e uma lista com trinta nomes. Um está riscado de outro jeito.

**10. Três irmãos, três chaves.** Casa Holtz. Furtar três chaves de três homens ou abrir três fechaduras.

**11. O banqueiro honesto.** Banco Ferrante. A prova do dinheiro de Konrad está no livro-razão.

**12. O dedo do santo.** Catedral. O bispo guarda a confissão de 1419.

**13. Outra noite de neblina.** Repetir o roubo da Casa da Moeda com um bando montado pelo jogador.

**14. O castelo.** Os autos do julgamento estão na sala do tesouro. O rei doente caminha sozinho na torre e talvez queira conversar.

### Finais

1. **O corvo viu.** Entregar Anselmo e Konrad à justiça. A cidade fica mais limpa e o jogador, sozinho.
2. **Os Trinta.** Refazer o bando com o nome do pai. Anselmo morre livre.
3. **Trinta corvins.** Vender a verdade a Konrad pelo mesmo preço. O jogador vira o que matou o pai.

### Trabalhos paralelos

Contratos no quadro da Corda Frouxa, dívidas de Hugo Montferrer, recados do Pulga, encomendas de Grete ("quero o castiçal, não outro castiçal"), aulas de espada com Dorte, disfarces de Odila, apostas na Cova e as confissões do padre Tibo.

## Direção de arte

### O render

Tudo é desenhado em 360 linhas (640 por 360 em tela 16:9) e ampliado sem suavizar. O HUD fica por cima em resolução cheia. **Testado.**

1. Cena com PBR: cor, normal e rugosidade procedurais, geradas do mesmo mapa de altura.
2. Sombra direcional suave de 2048, oclusão de ambiente, névoa.
3. Bloom fraco (0,35) e mapeamento de tom ACES.
4. Passe final: sombra fria e luz quente, 5 bits por canal com pontilhado de Bayer 4×4, vinheta.

Na engine definitiva entram ainda névoa volumétrica com feixe de luz, reflexo em poça e metal, e dispersão sob a pele e a cera.

**Paleta.** Dia de âmbar e pó. Entardecer de cobre. Noite azul profunda com janelas laranja. Pelo menos 10% da tela perto do preto. Sangue escuro e discreto.

**Efeitos.** Poeira, fumaça, faísca, farinha e lasca são quadradinhos translúcidos sem textura, como na referência.

### Modelos de personagem

![Personagens do projeto-base](imagens/d0.png)

As pessoas são esculpidas por código com campo de distância e têm anatomia de verdade: crânio, arcada, órbita, pálpebra, íris, nariz com narina, lábios com arco do cupido, orelha, músculo do pescoço, mão de cinco dedos que fecha. A roupa tem prega, costura, cadarço, cinto com fivela, bolsa de moedas e bainha. **Testado.**

| Regra | Valor |
| --- | --- |
| Triângulos de perto | 30 a 40 mil por pessoa |
| Triângulos de longe | Segundo nível a 36% da qualidade, a partir de 6 m |
| Ossos | 17, iguais aos corpos físicos |
| Rosto | Superfície suave; varia mandíbula, nariz, arcada, bochecha, idade e lábio pela semente |
| Roupa e armadura | Facetas aparentes: 50% da normal da face no pano, 62% no metal |
| Cabelo e barba | Massa com sulco mais mechas soltas que quebram a silhueta; grisalho a partir dos 42 anos |
| Guarda da Vigília | Malha de anéis, tabardo vinho com corvo, chapéu de ferro |
| Capa Negra | Placas em camadas, tabardo preto, capuz |

Não aceite: rosto pintado em esfera, mão em luva, braço de tubo, roupa colada no corpo.

Para o jogo final, substitua por corpo base do MakeHuman ou MPFB no Blender com o mesmo esqueleto de 17 ossos, 12 a 18 mil triângulos, quatro níveis de detalhe e expressões faciais. Confira a licença de cada recurso antes de publicar.

### Densidade de detalhe

| Elemento | Meta |
| --- | --- |
| Interior visitável | 25 a 40 objetos, todos com função no lugar |
| Fachada | Porta, soleira, janela com folha, viga, beiral, pelo menos 1 objeto de vida |
| Prédio | 700 a 1.500 triângulos |
| Arma | 300 a 900 triângulos, com fio, guarda, punho e pomo |
| Móvel | 100 a 500 triângulos |
| Textura | 64 pixels por metro, sem filtro |

### Som

Sem música constante. A cidade é o som: martelo em três ritmos, sino rachado, porco, reza, água. Música entra só em perseguição, na Cova e nas tabernas, tocada por Mirela dentro do mundo. Cada piso tem passo próprio, cada metal tem tilintar próprio e o ouvido abafado substitui a barra de vida baixa.

## Engine e arquitetura

### Recomendação: Godot 4.8

| Critério | Godot 4.8 | Unreal 5 | Unity 6 |
| --- | --- | --- | --- |
| IA edita bem o projeto | Sim: cena e script são texto | Difícil: blueprint é binário | Médio |
| Física de ragdoll | Jolt, padrão em projeto novo | Chaos, muito completa | PhysX, completa |
| Visual desejado | SubViewport em 640×360 resolve | Sobra recurso e pesa | Resolve |
| Prova de que funciona | O dev do jogo de referência usa Godot | Exanima e KCD2 não usam | Sem caso direto |
| Custo | Livre, licença MIT | Royalty acima de um limite | Plano pago acima de um limite |

A versão 4.8 saiu como estável em 10 de dezembro de 2026. Se algum plugin ainda não acompanhar, a 4.7.2 é a alternativa segura.

### Como mapear o projeto-base para Godot

| Projeto-base | Godot |
| --- | --- |
| `nucleo.ts`, classe Corpo | 17 `RigidBody3D` com `Generic6DOFJoint3D`, ou `PhysicalBoneSimulator3D` |
| Controle por velocidade | `_integrate_forces` escrevendo velocidade linear e angular |
| `varrerLamina` | `PhysicsDirectSpaceState3D.intersect_ray` em subpassos |
| `criarTela` | `SubViewport` 640×360 com filtro Nearest e shader de tela |
| `material()` | Shader com ruído ou texturas geradas uma vez e salvas |
| `montarCidade` | Ferramenta de editor que lê `dados.json` e cria a cena |
| `caminho` (A*) | `AStar3D` com a mesma malha, ou `NavigationServer3D` |
| `escultura.ts` | Provisório; troque por modelos do Blender |

### Módulos

| Módulo | Responsável por | Conversa com |
| --- | --- | --- |
| Corpo | Física, equilíbrio, pose, queda | Combate, Animação |
| Combate | Direção, golpe, guarda, chute, contato | Corpo, IA, HUD |
| Percepção | Luz, ruído, linha de visão, suspeita | IA, Crime |
| IA | Rotina, ronda, luta, fuga, denúncia | Percepção, Combate, Relógio |
| Crime | Eventos, testemunhas, procurado | IA, Missões |
| Saque | Recipientes, mochila, furto, gazua | Economia, Crime |
| Economia | Preço, loja, receptador, condição, aluguel | Saque, Missões |
| Cidade | Lê dados.json, monta blocos, horários | Relógio, IA |
| Missões | Etapas, diálogo, diário | Todos, por eventos |
| Tela e HUD | Render em 360 linhas, boneco, roda, cartões | Todos, só leitura |

Regras de arquitetura: física em passo fixo de 60 Hz, desenho separado. Dados em arquivo, nunca no código. Cada sistema fala por eventos (`crime_ocorreu`, `item_recolhido`, `hora_mudou`). NPC longe não tem física.

### Orçamento

| Item | Limite |
| --- | --- |
| Corpos com física ao mesmo tempo | 14 |
| Luzes com cálculo por quadro | 8 |
| Chamadas de desenho | 400 |
| Tempo de física por passo | 4 ms |

No teste, 12 pessoas com ragdoll custaram cerca de 1,3 ms por passo no processador, sem contar o desenho. Não medi quadros por segundo numa placa de vídeo real: a máquina de teste não tem uma.

### Etapas com critério de pronto

- [ ] **1. Corpo.** Anda, corre, agacha, cai e levanta. Pronto quando 40 quedas seguidas terminam em pé.
- [ ] **2. Combate.** Seis direções, guarda, aparo, chute, um inimigo que luta. Pronto quando uma luta contra um vigia é divertida sem mais nada.
- [ ] **3. Rua.** Um quarteirão completo com interiores do Ganso Gordo e da Corda Frouxa.
- [ ] **4. Ladrão.** Bolso, gazua, luz, ruído, recipientes, mochila.
- [ ] **5. Cidade viva.** Rotina, testemunha, Vigília, toque de recolher.
- [ ] **6. Primeira hora.** Prólogo até a missão 4 jogável do começo ao fim. **Mostre para gente de fora aqui.**
- [ ] **7. Economia.** Lojas, condição, receptador, mochila melhorada.
- [ ] **8. Cidade completa.** Mapa de 58 hectares, 38 lugares, lugares de nível 4 a 6.
- [ ] **9. História.** Missões 5 a 14 e finais.
- [ ] **10. Acabamento.** Som, opções, desempenho, tradução.

Um conselho direto: a lista inteira é trabalho de anos para uma equipe. Com IA dá para chegar rápido na etapa 6, e é ela que diz se o jogo merece as outras quatro.

### Como trabalhar com IA neste projeto

1. Um sistema por pedido. Pedido gigante volta raso.
2. Sempre envie este guia e o `dados.json`.
3. Peça teste antes de pedir beleza. Física errada fica bonita e continua errada.
4. Salve uma versão a cada etapa que funcionar.
5. Se a IA "simplificar" o contato da lâmina ou o ragdoll, recuse e aponte os arquivos testados.

### O que ainda não existe

O projeto-base tem corpo, combate do jogador, chute, cidade, feira, decoração, HUD e pessoas andando. Faltam:

- **Combate:** inimigo que ataca, punhos, arma de longe, troca entre cinto e costas, vida e ferimento.
- **Ladrão:** interiores, recipientes e mochila, gazua na tela, furto, Olhar Atento, lanterna, onda de ruído no HUD.
- **Mundo:** rotina dos 70 NPCs, testemunhas, Vigília, lojas, missões, pulo, som e salvamento.

Os prompts pedem isso, uma etapa por vez.

## Fontes

- Standard Procedures: [página na Steam](https://store.steampowered.com/app/3585490/Standard_Procedures/), [guia de controles](https://showgamer.com/en/prohozhdeniya-igr/9665-standard-procedures-gayd-i-prohozhdenie-dlya-novichkov), [física e movimento](https://standardprocedureswiki.wiki/guide/standard-procedures-physics), [perfil do desenvolvedor](https://bsky.app/profile/hipton.itch.io)
- Exanima: [guia rápido oficial](https://cdn.akamai.steamstatic.com/steam/apps/362490/manuals/Exanima_Quickstart_Guide.pdf)
- GTA VI: [mochila e receptador](https://gta.tech4gamers.com/gta-6/guides/stash-bags/)
- Godot: [arquivo de versões](https://godotengine.org/download/archive/), [Jolt como padrão](https://www.mycplus.com/game-development/game-engines/godot-game-engine/)
- Google AI Studio: [documentação do modo Build](https://ai.google.dev/gemini-api/docs/aistudio-build-mode)
- Nuremberg: [Schöner Brunnen](https://www.wikipedia.org/wiki/Sch%C3%B6ner_Brunnen)
- Kutná Hora: [fonte de pedra](https://destinace.kutnahora.cz/d/steinbrunnen?lang=2)
- Ofícios poluentes na borda da cidade: [capítulo sobre espaços abertos](https://www.taylorfrancis.com/books/9780203996676/chapters/10.4324/9780203996676-25)
- Vendedores do mesmo ramo lado a lado: [comércio na Europa medieval](https://www.worldhistory.org/article/1301/trade-in-medieval-Europe/)

Os detalhes visuais do Standard Procedures (17 segmentos, resolução interna perto de 640×360) são leitura das três imagens de referência do projeto, não informação do desenvolvedor.


---

# Lugares, recipientes e NPCs

São 38 lugares nomeados, 141 recipientes e 70 NPCs. Tudo aqui também está em `dados.json`, que é o arquivo que o jogo lê. O nível vai de 1 (fácil) a 6 (castelo e casa-forte).

![Mapa do protótipo](imagens/mapa-prototipo.png)

## Cimo do Corvo

### 1. Castelo de Corvemburgo (nível 6)

Residência do rei Aldemar III e sala do tesouro. Fundado sobre o rochedo onde, diz a lenda, dois corvos denunciaram os assassinos de São Meinrado. A torre velha tem a mesma fechadura desde 1419, porque ninguém sabe fazer outra igual.

- **Por dentro:** Portão com ponte levadiça e grade; pátio com poço e estrebaria; grande salão com mesa alta e tapeçarias contra o frio; capela; cozinha separada por medo de fogo; torre do tesouro com escada em caracol no sentido horário.
- **Entrada:** Só com passe, disfarce ou pelo escoadouro da cozinha (grade enferrujada).
- **Segurança:** 14 Capas Negras em 3 turnos, 2 na porta do tesouro, cães soltos no pátio à noite.

| Recipiente | Onde | Fechadura | Dentro |
| --- | --- | --- | --- |
| Cofre de três chaves | Torre do tesouro | real | Coroa menor do rei, 2× lingote de ouro, rubi, corrente de ouro |
| Burra | Câmara do rei | real | Colar de pérolas, safira lapidada, anel de sinete |
| Armário de parede | Câmara do rei | mestra | Livro de horas iluminado, xadrez de marfim |
| Arca ferrada | Sala da guarda | forte | Planta da muralha, moedas, armaduras |
| Armário de parede | Grande salão | boa | Saleiro de prata, castiçal de prata, taça de vidro veneziano |
| Bancada ou prateleira | Parede do grande salão | aberto | Tapeçaria enrolada |
| Nicho de relicário | Capela | mestra | Relicário de osso e cristal, cálice de prata dourada |
| Barril | Adega | aberto | 2× Vinho renano em jarro lacrado |
| Nicho falso | Torre velha | aberto | Cunho de moeda gasto, escritura selada |

### 2. Casa da Moeda (nível 6)

Onde a prata das minas vira pena e o ouro vira corvim. Em 1419, trinta ladrões entraram aqui numa noite de neblina. Vinte e nove foram enforcados. O mestre nunca disse quanto sumiu.

- **Por dentro:** Forno de fundição, rolos de prata, cepos de cunhagem com cunho de baixo cravado na madeira, balança do ensaiador, recortes de prata contados no fim do dia.
- **Entrada:** Uma porta só; todo mundo que sai é revistado.
- **Segurança:** 6 guardas, revista na saída, sino próprio.

| Recipiente | Onde | Fechadura | Dentro |
| --- | --- | --- | --- |
| Cofre de três chaves | Casa-forte | real | Lingote de ouro, 2× lingote de prata, 2× moedas |
| Burra | Sala do ensaiador | mestra | Pó de ouro em frasco, balança de precisão, cunho de moeda gasto |
| Bancada ou prateleira | Oficina | aberto | Colher de prata, ferramentas de ourives |
| Escrivaninha | Escritório | boa | Livro-razão, carta de crédito |

## Bairro Alto

### 3. Solar Adlerstein (nível 5)

Casa do lorde que o pai do jogador serviu por 19 anos. Lorde Konrad pagou o enterro mais barato que havia e cobrou a cama do morto. O quarto dos criados ainda tem o nome de Rolf riscado na viga.

- **Por dentro:** Pátio com cocheira, cozinha no térreo, salão com lareira de brasão no primeiro andar, quartos no segundo, criados no sótão, latrina projetada sobre o beco.
- **Entrada:** Porta de serviço no beco; a janela da latrina passa um homem magro.
- **Segurança:** 2 guardas de porta, 1 guarda pessoal, 1 mastim.

| Recipiente | Onde | Fechadura | Dentro |
| --- | --- | --- | --- |
| Burra | Escritório | mestra | Moedas, escritura selada, livro-razão |
| Cofrinho de toucador | Quarto da senhora | boa | Colar de pérolas, broche esmaltado |
| Arca ferrada | Quarto do lorde | forte | Gibão de veludo, anel de sinete |
| Armário de parede | Salão | simples | Castiçal de prata, caneca de prata, taça de vidro veneziano |
| Saco ou tulha | Cozinha | aberto | Pimenta em grão, queijo curado |
| Colchão de palha | Sótão dos criados | aberto | Moedas |
| Nicho falso | Viga do quarto de Rolf | aberto | Feixe de 3 gazuas, escritura selada |

### 4. Solar Montferrer (nível 4)

Casa de uma família de comerciantes de seda que comprou o título. Os vizinhos ainda os chamam de "os do pano". Dona Isaura compra prata demais para provar que não são.

- **Por dentro:** Vitrais com brasão recém-pintado, loja de seda no térreo com porta própria, salão com tapeçaria comprada usada.
- **Entrada:** Porta da loja de dia; varanda sobre o beco à noite.
- **Segurança:** 1 guarda de porta, criada que não dorme.

| Recipiente | Onde | Fechadura | Dentro |
| --- | --- | --- | --- |
| Arca ferrada | Depósito | forte | 2× Rolo de seda, rolo de linho fino |
| Cofrinho de toucador | Quarto | boa | Corrente de ouro, anel com granada |
| Armário de parede | Salão | boa | Saleiro de prata, colher de prata, espelho de mão |
| Escrivaninha | Loja | simples | Carta de crédito, moedas |

### 5. Solar Valcroix (nível 4)

Casa de um cavaleiro falido que esconde as dívidas atrás de festas. Metade da prata é estanho polido. A outra metade está penhorada em dois lugares ao mesmo tempo.

- **Por dentro:** Salão grande demais para a mobília, manchas claras onde havia quadros e tapeçarias, adega vazia com uma arca nova no fundo.
- **Entrada:** Festa toda sexta: entra quem estiver bem vestido.
- **Segurança:** 1 guarda pessoal bêbado.

| Recipiente | Onde | Fechadura | Dentro |
| --- | --- | --- | --- |
| Arca de tábua | Salão | simples | Caneca de prata, taça de vidro veneziano, alaúde |
| Nicho falso | Adega | aberto | Moedas, anel de sinete |
| Armário de parede | Quarto | boa | Gibão de veludo, gola de arminho |
| Escrivaninha | Escritório | simples | Escritura selada, livro-razão |

### 6. Casa do Juiz Eberhardt (nível 4)

Residência do homem que assina os enforcamentos. Presidiu o julgamento de 1419. Guarda em casa uma cópia dos autos porque não confia na original.

- **Por dentro:** Biblioteca de 19 livros acorrentados, cadeira alta, crucifixo, relógio de areia.
- **Entrada:** Ele sai às 7h e volta às 17h; a cozinheira sai às 10h para o mercado.
- **Segurança:** Ronda dobrada na rua.

| Recipiente | Onde | Fechadura | Dentro |
| --- | --- | --- | --- |
| Escrivaninha | Biblioteca | forte | Escritura selada, livro-razão |
| Burra | Quarto | forte | Moedas, corrente de ouro |
| Bancada ou prateleira | Biblioteca | aberto | Livro de horas iluminado, astrolábio de latão |

### 7. A Pega Dourada (nível 5)

Joalheria e ourivesaria de mestre Lienhard Goldmann. A placa mostra uma pega, a ave que rouba o que brilha. O mestre acha engraçado. A guilda não.

- **Por dentro:** Janela-balcão com grade que baixa à noite, bancada de peles sob o ourives para não perder limalha, forja pequena, pedra de toque, casa-forte embutida na parede.
- **Entrada:** Loja das 8h às 17h; à noite, telhado e claraboia da forja.
- **Segurança:** 1 guarda na porta dia e noite, aprendiz dorme na loja.

| Recipiente | Onde | Fechadura | Dentro |
| --- | --- | --- | --- |
| Bancada ou prateleira | Loja | aberto | Broche esmaltado, anel com granada, colher de prata |
| Burra | Casa-forte | mestra | Safira lapidada, rubi, corrente de ouro, colar de pérolas |
| Gaveta | Bancada do mestre | boa | Pó de ouro em frasco, ferramentas de ourives |
| Cofrinho de toucador | Quarto do mestre | boa | Moedas, anel de sinete |
| Nicho falso | Sob a forja | aberto | Lingote de prata |

## Praça do Mercado

### 8. Banco Ferrante (nível 6)

Filial de uma casa bancária da Lombardia. Empresta para o rei, e por isso ninguém pergunta para quem mais empresta. O banco é literalmente um banco: a mesa de câmbio na arcada.

- **Por dentro:** Arcada com mesas de câmbio cobertas de feltro verde, balanças, ábaco de fichas, escritório com cartas de crédito, porão abobadado com porta de ferro.
- **Entrada:** Arcada aberta das 9h às 16h; porão pelo poço do pátio.
- **Segurança:** 3 guardas da casa, ferrolho interno, sineta de cordão.

| Recipiente | Onde | Fechadura | Dentro |
| --- | --- | --- | --- |
| Cofre de três chaves | Porão | real | Moedas, lingote de prata, lingote de ouro |
| Escrivaninha | Escritório | forte | 2× Carta de crédito, livro-razão |
| Bancada ou prateleira | Arcada | aberto | Balança de precisão, moedas |
| Burra | Quarto do gerente | mestra | Corrente de ouro, moedas |

### 9. Casa Holtz & Irmãos (nível 5)

Banco local que guarda o dinheiro das guildas. Três irmãos, três chaves, e faz um ano que dois deles não se falam. Para abrir o cofre, precisam almoçar juntos toda segunda.

- **Por dentro:** Balcão alto com grade de madeira, cofre de três chaves à vista de propósito, quartos dos irmãos em andares diferentes.
- **Entrada:** Balcão das 9h às 15h; porta dos fundos na Viela do Selo.
- **Segurança:** 2 guardas da casa; cada irmão leva a própria chave no pescoço.

| Recipiente | Onde | Fechadura | Dentro |
| --- | --- | --- | --- |
| Cofre de três chaves | Sala do cofre | mestra | Moedas, lingote de prata, corrente de ouro |
| Escrivaninha | Balcão | boa | Livro-razão, carta de crédito |
| Arca ferrada | Quarto de Ulrich | forte | Moedas, caneca de prata |
| Cofrinho de toucador | Quarto de Jost | boa | Anel com granada, dados viciados |
| Colchão de palha | Quarto de Veit | aberto | Moedas |

### 10. Paço Municipal (nível 4)

Conselho, tribunal, arquivo e torre do sino. O sino se chama Irmtraud e rachou no dia dos vinte e nove enforcamentos. Nunca foi refundido.

- **Por dentro:** Salão do conselho com bancos em U, arquivo com arcas por guilda, medida-padrão de vara gravada na parede de fora, pelourinho em frente.
- **Entrada:** Aberto de dia; arquivo trancado.
- **Segurança:** 2 vigias na porta, 1 na torre.

| Recipiente | Onde | Fechadura | Dentro |
| --- | --- | --- | --- |
| Cofre de três chaves | Arquivo | forte | 2× Escritura selada, livro-razão |
| Burra | Tesouraria | forte | 2× Moedas |
| Armário de parede | Salão | boa | Caneca de prata, vinho renano em jarro lacrado |

### 11. Botica do Grifo Verde (nível 3)

Remédios, venenos com outro nome e açúcar, que também é remédio. Mestre Benedikt jura que o crocodilo empalhado é um dragão jovem. Vende esponja soporífera a quem sabe pedir.

- **Por dentro:** Potes de cerâmica rotulados em latim, almofariz de bronze, gaveteiro (coisa rara na cidade), crocodilo pendurado, jardim de ervas nos fundos.
- **Entrada:** Loja das 8h às 18h; portão do jardim.
- **Segurança:** Ninguém; a filha acorda fácil.

| Recipiente | Onde | Fechadura | Dentro |
| --- | --- | --- | --- |
| Gaveta | Loja | simples | Pimenta em grão, canela em pau |
| Gaveta | Loja | simples | Triaga em pote, unguento de feridas |
| Gaveta | Loja | boa | Açafrão, almíscar |
| Armário de parede | Laboratório | boa | Esponja soporífera, frasco de mercúrio |
| Arca de tábua | Quarto | simples | Moedas, camisa de linho |
| Pote de barro | Loja | aberto | Pão de açúcar |

### 12. Taberna do Ganso Gordo (nível 2)

Taberna respeitável e cara; alvo da segunda missão. Baltasar Pommer dilui a cerveja e sonega o imposto da bebida. O que ele não declara está num baú atrás dos sacos de nabo.

- **Por dentro:** Salão com mesas de cavalete e bancos corridos, barris sobre suportes, cozinha com fogão de pedra, espeto e caldeirão, despensa, escada para os quartos.
- **Entrada:** Porta da frente aberta até as 21h; cozinha com porta para o beco, trancada depois das 22h.
- **Segurança:** Cozinheiro até 23h, ajudante dorme na despensa, sem guardas.

| Recipiente | Onde | Fechadura | Dentro |
| --- | --- | --- | --- |
| Arca ferrada | Fundo da cozinha, atrás dos sacos de nabo | simples | Moedas, caneca de prata |
| Saco ou tulha | Cozinha | aberto | Saco de nabos |
| Saco ou tulha | Despensa | aberto | Saquinho de sal, queijo curado |
| Barril | Salão | aberto | Jarro de cerveja |
| Armário de parede | Despensa | aberto | Presunto defumado, vinho comum |
| Arca de tábua | Quarto do taberneiro | simples | Camisa de linho, moedas |
| Colchão de palha | Quarto do ajudante | aberto | Moedas |

### 13. Agulha & Dedal (nível 2)

Alfaiataria de mestra Odila Scherer; roupas, disfarces e mochila. Viúva que herdou a cadeira do marido na guilda e provou ser melhor que ele. Reconhece qualquer casaco que já costurou, mesmo tingido.

- **Por dentro:** Mesa alta junto à janela, tesouras de ferro, rolos de lã e linho em prateleira, manequim de vime, ferro de passar a brasa.
- **Entrada:** Loja das 8h às 18h.
- **Segurança:** Ninguém; dois aprendizes no sótão.

| Recipiente | Onde | Fechadura | Dentro |
| --- | --- | --- | --- |
| Bancada ou prateleira | Loja | aberto | Rolo de linho fino, luvas de pelica, sapatos de bico |
| Varal ou cabide | Loja | aberto | Capa de lã, camisa de linho |
| Arca de tábua | Quarto | boa | Moedas, rolo de seda |
| Gaveta | Mesa | aberto | Fivelas de latão |

### 14. Mercado de Carne (nível 1)

Galpão das bancas de açougueiro, sobre o canal para lavar o sangue. A lei manda vender carne à luz do dia, para o freguês ver a cor. À noite sobram ganchos, gatos e quem não quer ser visto.

- **Por dentro:** Doze bancas de carvalho, ganchos de ferro, calha no chão para o canal, cães embaixo das mesas.
- **Entrada:** Aberto de todos os lados.
- **Segurança:** Cães de rua.

| Recipiente | Onde | Fechadura | Dentro |
| --- | --- | --- | --- |
| Bancada ou prateleira | Bancas | aberto | Presunto defumado |
| Barril | Fundos | aberto | Saquinho de sal |
| Caixa de esmolas | Coluna de São Bartolomeu | simples | Esmolas em farpas |

### 15. Padaria de Hanne (nível 1)

Forno que não apaga desde a inauguração. A lei castiga pão com peso a menos. Hanne dá treze por dúzia para nunca ser acusada.

- **Por dentro:** Forno de abóbada, masseira de madeira, pás compridas, tulha de farinha, gato de serviço.
- **Entrada:** Trabalha das 2h às 14h, dorme à tarde.
- **Segurança:** O padeiro está acordado quando a cidade dorme.

| Recipiente | Onde | Fechadura | Dentro |
| --- | --- | --- | --- |
| Saco ou tulha | Depósito | aberto | Pão de centeio |
| Pote de barro | Prateleira | aberto | Moedas |
| Arca de tábua | Quarto | simples | Camisa de linho, moedas |

## Terras de São Meinrado

### 16. Catedral de São Meinrado (nível 5)

Sé da cidade; em obras há 80 anos. O osso do dedo do santo fica atrás do altar. O povo jura que os dois corvos de pedra da fachada mudam de posição quando há um ladrão na missa.

- **Por dentro:** Nave com andaimes e guindaste de roda, vitrais, altares de guilda, sacristia com gaveteiro de paramentos, cripta, torre inacabada.
- **Entrada:** Aberta do amanhecer às completas (21h); andaime externo à noite.
- **Segurança:** Sacristão com lanterna, 2 vigias na praça.

| Recipiente | Onde | Fechadura | Dentro |
| --- | --- | --- | --- |
| Nicho de relicário | Atrás do altar-mor | mestra | Relicário de osso e cristal |
| Gaveta | Sacristia | boa | Cálice de prata dourada, incenso |
| Cofre de três chaves | Sala do capítulo | forte | Moedas, livro de horas iluminado |
| Caixa de esmolas | Entrada | boa | Esmolas em farpas |
| Caixa de esmolas | Altar dos padeiros | simples | Esmolas em farpas |
| Armário de parede | Sacristia | simples | 2× Maço de velas de cera |

### 17. Convento e Hospital de Santa Clara (nível 3)

Hospital de pobres, escola de meninas e melhor queijo da cidade. Irmã Agnes foi de família rica e sabe exatamente o que cada peça roubada vale. Cuida de feridos sem perguntar nomes.

- **Por dentro:** Claustro com poço, enfermaria com dez camas e dois doentes por cama, herbário, refeitório, tear.
- **Entrada:** Portaria com roda; muro do pomar com 2,4 m.
- **Segurança:** Irmã porteira, sino.

| Recipiente | Onde | Fechadura | Dentro |
| --- | --- | --- | --- |
| Armário de parede | Enfermaria | simples | Unguento de feridas, triaga em pote |
| Gaveta | Sacristia | boa | Cálice de prata dourada |
| Arca de tábua | Rouparia | simples | Rolo de linho fino, camisa de linho |
| Saco ou tulha | Despensa | aberto | Queijo curado, saquinho de sal |

### 18. Capela de São Dimas (nível 1)

Igreja dos pobres, dedicada ao bom ladrão. O padre Tibo só tranca a porta quando chove. Quem esconde dinheiro na caixa de esmolas dorme tranquilo por uma noite.

- **Por dentro:** Chão de terra batida com palha, altar de madeira pintada, ex-votos de cera, sino pequeno, cemitério dos indigentes ao lado.
- **Entrada:** Sempre aberta; dentro dela a Vigília não prende (santuário por 1 noite).
- **Segurança:** Ninguém.

| Recipiente | Onde | Fechadura | Dentro |
| --- | --- | --- | --- |
| Caixa de esmolas | Entrada | simples | Esmolas em farpas |
| Armário de parede | Altar | aberto | Maço de velas de cera |
| Nicho falso | Atrás de São Dimas | aberto | Feixe de 3 gazuas, moedas |

### 19. Celeiro Municipal (nível 2)

Reserva de grão para cerco e fome. O conselho diz que há grão para sete meses. O feitor sabe que há para três.

- **Por dentro:** Três pisos de madeira, polia externa, gatos registrados na folha de pagamento, pás para revirar o grão.
- **Entrada:** Só com guia do Paço.
- **Segurança:** 1 vigia, gatos.

| Recipiente | Onde | Fechadura | Dentro |
| --- | --- | --- | --- |
| Saco ou tulha | Térreo | aberto | Saco de nabos, saquinho de sal |
| Escrivaninha | Guarita | simples | Livro-razão, moedas |

## Rua dos Martelos

### 20. Forja dos Três Martelos (nível 3)

Armeiro de luxo; fornece a Vigília e os nobres. Mestre Reinhold Eisen só assina lâmina que dobra e volta. A marca dos três martelos vale mais que o aço.

- **Por dentro:** Duas forjas com fole de couro, bigornas em cepo, tina de têmpera, roda de amolar a pé, loja da frente com armas na parede.
- **Entrada:** Loja das 7h às 18h; carvoeira nos fundos.
- **Segurança:** 1 guarda de porta de dia; à noite 1 ronda e o cachorro Bigorna.

| Recipiente | Onde | Fechadura | Dentro |
| --- | --- | --- | --- |
| Bancada ou prateleira | Loja | aberto | Armas, armaduras |
| Arca ferrada | Loja | forte | Moedas, fivelas de latão |
| Bancada ou prateleira | Forja | aberto | 2× Barra de aço, saco de pregos |
| Armário de parede | Depósito | boa | Armas, armaduras |
| Arca de tábua | Quarto do mestre | simples | Moedas, capa de lã |

### 21. Forja do Coxo (nível 1)

Ferreiro do povo: ferraduras, panelas e consertos baratos. Gunther perdeu a perna na guerra que ninguém lembra por que começou. Conserta arma sem marca e sem pergunta, por um terço a mais.

- **Por dentro:** Uma forja, um fole furado remendado, montes de sucata, ferraduras penduradas.
- **Entrada:** Aberto até as 20h.
- **Segurança:** O próprio Gunther.

| Recipiente | Onde | Fechadura | Dentro |
| --- | --- | --- | --- |
| Bancada ou prateleira | Oficina | aberto | Saco de pregos, barra de aço, armas |
| Pote de barro | Prateleira | aberto | Moedas |

### 22. Carpintaria Zimmer (nível 1)

Móveis, caixões e andaimes da catedral. Quem encomenda arca com fundo falso paga adiantado e leva a planta embora. O velho Zimmer lembra de todas.

- **Por dentro:** Cavaletes, plainas, tábuas secando no pátio, cheiro de resina, três caixões prontos por precaução.
- **Entrada:** Pátio aberto de dia.
- **Segurança:** Aprendizes.

| Recipiente | Onde | Fechadura | Dentro |
| --- | --- | --- | --- |
| Armário de parede | Oficina | aberto | Saco de pregos |
| Arca de tábua | Casa | simples | Moedas, camisa de linho |
| Nicho falso | Fundo de um caixão | aberto | Planta da muralha |

### 23. Casa da Guilda dos Tecelões (nível 3)

Sede da guilda mais rica depois dos ourives. A guilda controla a largura do pano com uma vara de bronze. Já houve morte por dois dedos de diferença.

- **Por dentro:** Salão com mesa em U e estandarte, depósito de fardos, vara-padrão, livro de mestres.
- **Entrada:** Reunião às terças; caseiro mora no térreo.
- **Segurança:** Caseiro e sino.

| Recipiente | Onde | Fechadura | Dentro |
| --- | --- | --- | --- |
| Cofre de três chaves | Salão | forte | Moedas, caneca de prata |
| Bancada ou prateleira | Depósito | aberto | 2× Rolo de linho fino |
| Armário de parede | Salão | simples | Caneca de prata, vinho comum |

### 24. Cervejaria do Corvo Tonto (nível 2)

Abastece dez tabernas e a guarda. Os mestres juram que a água vem antes do curtume. É verdade desde que mudaram o cano, há dois anos.

- **Por dentro:** Caldeira de cobre, tinas de fermentação, malte no sótão, carroça de barris.
- **Entrada:** Pátio aberto das 5h às 16h.
- **Segurança:** Carroceiros.

| Recipiente | Onde | Fechadura | Dentro |
| --- | --- | --- | --- |
| Barril | Pátio | aberto | Jarro de cerveja |
| Escrivaninha | Escritório | simples | Moedas, livro-razão |
| Saco ou tulha | Sótão | aberto | Saquinho de sal |

### 25. Azenha da Levada (nível 1)

Moinho de água no canal que corta a cidade. O moleiro cobra uma parte em dezesseis e todos sabem que tira uma em doze.

- **Por dentro:** Roda de madeira, mó de pedra, engrenagens que matam quem se distrai, farinha no ar.
- **Entrada:** Trabalha de dia.
- **Segurança:** O moleiro, desconfiado por profissão.

| Recipiente | Onde | Fechadura | Dentro |
| --- | --- | --- | --- |
| Saco ou tulha | Térreo | aberto | Pão de centeio, saco de nabos |
| Pote de barro | Andar de cima | aberto | Moedas |

## Portão da Ponte

### 26. Quartel da Vigília e a Gaiola (nível 5)

Quartel, arsenal e prisão. A prisão se chama Gaiola porque a primeira era uma, pendurada na praça. O capitão Dressler guarda a chave e o hábito.

- **Por dentro:** Dormitório de catres, arsenal com alabardas em pé, sala do capitão, seis celas no subsolo, pátio de treino com bonecos de palha.
- **Entrada:** Entrada pela frente; celas têm ralo para o canal.
- **Segurança:** 30 vigias em 3 turnos.

| Recipiente | Onde | Fechadura | Dentro |
| --- | --- | --- | --- |
| Armário de parede | Arsenal | forte | 2× Armas, armaduras |
| Burra | Sala do capitão | forte | Moedas, livro-razão |
| Arca de tábua | Dormitório | simples | Capa de lã, dados viciados |
| Arca ferrada | Depósito de provas | boa | Itens apreendidos |

### 27. Estalagem da Ponte (nível 3)

Hospedaria de mercadores, com registro de hóspedes. A lei manda anotar todo hóspede e mandar a lista ao Paço antes do sino. É por isso que o jogador não pode dormir aqui.

- **Por dentro:** Pátio com galerias de madeira, estrebaria para vinte cavalos, quartos com três camas, sala de jantar comum.
- **Entrada:** Porta da frente aberta até as 22h.
- **Segurança:** Porteiro noturno, hóspedes armados.

| Recipiente | Onde | Fechadura | Dentro |
| --- | --- | --- | --- |
| Arca de tábua | Quarto 1 | simples | Moedas, capa de lã |
| Arca de tábua | Quarto 2 | boa | Canela em pau, pimenta em grão |
| Cofrinho de toucador | Quarto 3 | simples | Anel com granada |
| Escrivaninha | Recepção | simples | Moedas, livro-razão |

### 28. Estrebaria Rossi (nível 1)

Aluguel de cavalos e ferrador. Marta fala melhor com os cavalos do que com os clientes, e avisa quais mercadores viajam sem escolta.

- **Por dentro:** Doze baias, feno no sótão, selas em cavalete, bebedouro de pedra.
- **Entrada:** Aberta das 5h às 20h.
- **Segurança:** Cavalos nervosos: fazem barulho com estranhos.

| Recipiente | Onde | Fechadura | Dentro |
| --- | --- | --- | --- |
| Saco ou tulha | Selaria | aberto | Pele curtida |
| Arca de tábua | Quarto de Marta | simples | Moedas |
| Barril | Pátio | aberto | Saco de nabos |

### 29. Armazém da Alfândega (nível 3)

Onde a mercadoria espera o imposto. Fardo sem lacre some, fardo com lacre some mais caro. O fiscal Krug sabe o preço dos dois.

- **Por dentro:** Fardos empilhados, balança romana, lacres de chumbo, ratos.
- **Entrada:** Aberto de dia; doca de carga à noite.
- **Segurança:** 2 vigias.

| Recipiente | Onde | Fechadura | Dentro |
| --- | --- | --- | --- |
| Bancada ou prateleira | Depósito | aberto | Rolo de linho fino, saquinho de sal |
| Arca ferrada | Gaiola de valores | boa | Pimenta em grão, rolo de seda |
| Escrivaninha | Fiscal | boa | Livro-razão, moedas |

## Baixa do Curtume

### 30. A Corda Frouxa (nível 2)

Taberna suspeita e primeira casa do jogador. O nome vem do enforcado que sobreviveu porque a corda estava frouxa: era o avô da dona. Aqui não há livro de hóspedes, e é isso que custa caro.

- **Por dentro:** Salão baixo com fumaça, três saídas, alçapão atrás do balcão para o porão de brigas (a Cova), escada para quatro quartos; o do jogador dá para o telhado.
- **Entrada:** Aberta das 11h às 3h.
- **Segurança:** O Mudo, porteiro de 1,95 m.

| Recipiente | Onde | Fechadura | Dentro |
| --- | --- | --- | --- |
| Barril | Salão | aberto | Jarro de cerveja |
| Arca de tábua | Balcão | boa | Moedas, dados viciados |
| Nicho falso | Porão | aberto | Feixe de 3 gazuas |
| Baú do jogador | Quarto do jogador | aberto | O que o jogador guardar |
| Rack de armas | Quarto do jogador | aberto | Até 4 armas |

### 31. Velas da Viúva Grete (nível 2)

Loja de velas de sebo e receptação. Grete derrete vela e prata no mesmo fogão. Paga menos que o ourives e pergunta menos também.

- **Por dentro:** Caldeirão de sebo, varas com pavios mergulhados, cheiro forte que esconde o da fundição, cômodo atrás da cortina de couro.
- **Entrada:** Loja das 9h às 19h; receptação só depois das 20h, com três batidas.
- **Segurança:** Sobrinho Pieter com um porrete.

| Recipiente | Onde | Fechadura | Dentro |
| --- | --- | --- | --- |
| Bancada ou prateleira | Loja | aberto | Maço de velas de cera, bloco de cera de abelha |
| Burra | Atrás da cortina | forte | Moedas, colher de prata |
| Nicho falso | Chaminé | aberto | Broche esmaltado |

### 32. Curtume Gerber (nível 1)

Couro, urina e má fama, no fim do canal. A lei empurrou os curtidores para onde a água sai. Os Gerber ganham bem e ninguém os convida para nada.

- **Por dentro:** Tanques no chão, peles esticadas em bastidores, casca de carvalho moída, cheiro que apaga rastro de cachorro.
- **Entrada:** Aberto de dia.
- **Segurança:** Ninguém quer entrar.

| Recipiente | Onde | Fechadura | Dentro |
| --- | --- | --- | --- |
| Bancada ou prateleira | Pátio | aberto | 2× Pele curtida |
| Pote de barro | Casa | aberto | Moedas |

### 33. Casa de Banhos da Lua (nível 2)

Banho quente, barbeiro, sangria e conversa. Nobre e carroceiro ficam iguais sem roupa, e as bolsas ficam penduradas no mesmo cabide.

- **Por dentro:** Tinas de madeira com dossel de linho, fogo no porão, barbeiro que arranca dente, cabides na entrada.
- **Entrada:** Aberta das 10h às 22h, fechada aos domingos.
- **Segurança:** Atendente; 1 guarda pessoal quando há nobre.

| Recipiente | Onde | Fechadura | Dentro |
| --- | --- | --- | --- |
| Varal ou cabide | Vestiário | aberto | Gibão de veludo, luvas de pelica |
| Cofrinho de toucador | Balcão | boa | Moedas |
| Armário de parede | Barbeiro | simples | Unguento de feridas, espelho de mão |

### 34. Arco dos Mendigos (nível 1)

Onde o jogador acorda: vão da muralha com palha e fogueira. Os mendigos têm guilda própria, com lugares marcados e hora de troca. O lugar do jogador é emprestado.

- **Por dentro:** Palha, panos, braseiro, uma tigela, nomes riscados na pedra.
- **Entrada:** Aberto.
- **Segurança:** Os próprios mendigos.

| Recipiente | Onde | Fechadura | Dentro |
| --- | --- | --- | --- |
| Nicho falso | Pedra solta | aberto | Moedas |

### 35. Cocheira de Anselmo (nível 1)

Casa do velho ladrão que dá as primeiras missões. Era cocheira de um solar que pegou fogo. Anselmo escolheu porque tem duas saídas e nenhum vizinho.

- **Por dentro:** Uma cama, um baú, uma mesa com pano preto onde ele treina os dedos que sobraram, um sino amarrado na porta.
- **Entrada:** Porta sempre encostada.
- **Segurança:** Anselmo dorme pouco.

| Recipiente | Onde | Fechadura | Dentro |
| --- | --- | --- | --- |
| Arca de tábua | Quarto | boa | Feixe de 3 gazuas, moedas |
| Nicho falso | Sob a manjedoura | aberto | Cunho de moeda gasto |

### 36. Cemitério dos Indigentes (nível 1)

Onde o pai do jogador está enterrado. Rolf Kessler tem uma cruz de tábua com o nome escrito a carvão. Alguém deixa uma pena de corvo ali toda semana.

- **Por dentro:** Cruzes de madeira, cova comum aberta com tábuas por cima, casa de ossos, coveiro com lampião.
- **Entrada:** Muro baixo de 1,1 m.
- **Segurança:** Coveiro Hob.

| Recipiente | Onde | Fechadura | Dentro |
| --- | --- | --- | --- |
| Arca de tábua | Casa de ossos | simples | Maço de velas de cera, moedas |

### 37. O Barril Furado (nível 1)

Cervejaria barata de carregadores e curtidores. O barril da porta tem mesmo um furo, e é por ele que sai a cerveja de quem não paga: o que escorre é de graça para quem deitar embaixo.

- **Por dentro:** Bancos de tronco, chão de palha trocada às segundas, dardos numa tampa de barril, cuspidores, um cachorro sem dono.
- **Entrada:** Aberta das 10h às 2h.
- **Segurança:** Os próprios fregueses.

| Recipiente | Onde | Fechadura | Dentro |
| --- | --- | --- | --- |
| Barril | Salão | aberto | Jarro de cerveja |
| Pote de barro | Balcão | aberto | Moedas |
| Colchão de palha | Sótão | aberto | Moedas |

### 38. Adega do Cego (nível 2)

Porão de vinho com música; onde artesão bem de vida vai fingir que é nobre. O dono enxerga perfeitamente. O cego era o antigo, que perdeu a adega nos dados para alguém que ele jurou ter visto trapacear.

- **Por dentro:** Escada de pedra para um porão abobadado, tonéis deitados, velas em garrafa de barro, estrado para o alaúde.
- **Entrada:** Aberta das 16h à meia-noite.
- **Segurança:** Porteiro magro e gentil, com uma faca.

| Recipiente | Onde | Fechadura | Dentro |
| --- | --- | --- | --- |
| Barril | Porão | aberto | Vinho comum, vinho renano em jarro lacrado |
| Arca de tábua | Quarto | boa | Moedas, camisa de linho |
| Cofrinho de toucador | Balcão | simples | Moedas |

## NPCs com nome

Bolsa em corvins. Dificuldade do furto de 1 a 5.

| Nome | Idade | Ofício | Trabalha em | Mora em | Bolsa | Furto | Quem é |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Anselmo Dois-Dedos | 67 | Ladrão aposentado | Cocheira de Anselmo | Cocheira de Anselmo | 0,5 a 1,5 | 4 | Perdeu três dedos em vez do pescoço em 1419 e nunca explicou por quê. Ensina com pena e cobra com carinho. |
| Brida Strick | 44 | Dona da Corda Frouxa | A Corda Frouxa | A Corda Frouxa | 2,0 a 6,0 | 4 | Neta do enforcado que sobreviveu. Só confia em quem paga adiantado e em quem já apanhou calado. |
| O Mudo | 35 | Porteiro | A Corda Frouxa | A Corda Frouxa | 0,4 a 1,2 | 3 | Fala três línguas. Descobriu que ninguém pede desculpas a quem fica em silêncio. |
| Lisel | 22 | Atendente e informante | A Corda Frouxa | A Corda Frouxa | 0,3 a 1,0 | 2 | Vende segredos por pena e mentiras por corvim. Junta dinheiro para comprar a própria casa de banhos. |
| Kasimir, o Punho | 31 | Lutador da Cova | A Corda Frouxa | Arco dos Mendigos | 0,5 a 2,0 | 3 | Ex-carregador da ponte. Luta por dinheiro, perde por mais dinheiro. Ensina briga de punhos. |
| Baltasar Pommer | 52 | Taberneiro | Taberna do Ganso Gordo | Taberna do Ganso Gordo | 3,0 a 8,0 | 3 | Conta as moedas duas vezes e as canecas três. Tem pesadelo com o fiscal do imposto da bebida. |
| Gerda Pommer | 47 | Cozinheira | Taberna do Ganso Gordo | Taberna do Ganso Gordo | 0,4 a 1,2 | 2 | Sabe do baú, sabe da amante, e está juntando para fugir com o dinheiro do baú. |
| Emil | 15 | Ajudante de cozinha | Taberna do Ganso Gordo | Taberna do Ganso Gordo | 0,1 a 0,3 | 1 | Dorme na despensa e ronca. Se acordar, grita. Se ganhar um pão, esquece. |
| Odila Scherer | 49 | Mestra alfaiate | Agulha & Dedal | Agulha & Dedal | 2,5 a 6,0 | 3 | Costurou o traje de casamento de metade da cidade e a mortalha da outra. |
| Fritz e Karl | 17 | Aprendizes de alfaiate | Agulha & Dedal | Agulha & Dedal | 0,1 a 0,4 | 1 | Gêmeos. Um é bom com a agulha; ninguém sabe dizer qual. |
| Benedikt Apfel | 58 | Boticário | Botica do Grifo Verde | Botica do Grifo Verde | 3,0 a 7,0 | 3 | Matou um cônego por engano e curou um bispo por acaso. A carreira depende do segundo. |
| Clara Apfel | 19 | Filha do boticário | Botica do Grifo Verde | Botica do Grifo Verde | 0,4 a 1,2 | 2 | Aprendeu latim lendo rótulos. Mistura melhor que o pai e assina com o nome dele. |
| Hanne Brot | 40 | Padeira | Padaria de Hanne | Padaria de Hanne | 0,6 a 1,8 | 2 | Trabalha de noite e vê todo mundo que não devia estar na rua. Conta por um favor. |
| Lienhard Goldmann | 61 | Mestre ourives | A Pega Dourada | A Pega Dourada | 6,0 a 14,0 | 4 | Enxerga mal de longe e perfeitamente a um palmo. Reconhece a própria peça pelo tato. |
| Sabine Goldmann | 26 | Herdeira | A Pega Dourada | A Pega Dourada | 4,0 a 11,0 | 4 | Quer vender a loja; o pai quer morrer nela. Deixa a janela aberta por esquecimento, ou não. |
| Wolf | 14 | Aprendiz de ourives | A Pega Dourada | A Pega Dourada | 0,2 a 0,6 | 1 | Dorme com um apito no pescoço. Já apitou para um gato. |
| Reinhold Eisen | 50 | Mestre armeiro | Forja dos Três Martelos | Forja dos Três Martelos | 4,0 a 9,0 | 4 | Surdo do ouvido esquerdo, o do lado do martelo. Furto e conversa funcionam melhor por ali. |
| Dorte Eisen | 23 | Afiadora | Forja dos Três Martelos | Forja dos Três Martelos | 0,6 a 1,6 | 3 | Testa cada lâmina e sabe usar todas. Melhor espadachim da rua, sem licença. |
| Gunther Coxo | 45 | Ferreiro do povo | Forja do Coxo | Forja do Coxo | 0,8 a 2,2 | 2 | Foi soldado. Conserta espada com cuidado de quem já dependeu de uma. |
| Alarich Zimmer | 63 | Carpinteiro | Carpintaria Zimmer | Carpintaria Zimmer | 1,0 a 3,0 | 2 | Fez a forca de 1419. Aceitou o dinheiro e nunca mais fez outra. |
| Irma Zimmer | 34 | Entalhadora | Carpintaria Zimmer | Carpintaria Zimmer | 0,5 a 1,5 | 2 | Esculpe os corvos novos da catedral. Dá a eles o rosto de gente que deve. |
| Mechtild Weber | 55 | Decana dos tecelões | Casa da Guilda dos Tecelões | Casa da Guilda dos Tecelões | 5,0 a 12,0 | 4 | Fez greve aos 20 e a proibiu aos 50. Mede as pessoas como mede pano. |
| Oswin Brauer | 42 | Mestre cervejeiro | Cervejaria do Corvo Tonto | Cervejaria do Corvo Tonto | 2,0 a 5,0 | 2 | Prova o próprio produto por dever. Fica generoso depois das 15h. |
| Til Müller | 38 | Moleiro | Azenha da Levada | Azenha da Levada | 1,2 a 3,0 | 3 | Todos o chamam de ladrão. É. Mas nunca do pobre, diz ele. |
| Lorde Konrad Adlerstein | 58 | Conselheiro do rei | Paço Municipal | Solar Adlerstein | 12,0 a 26,0 | 5 | Financiou um roubo em 1419 e um enforcamento em 1419. O segundo saiu mais barato. |
| Dama Mathilde Adlerstein | 51 | Senhora da casa | Solar Adlerstein | Solar Adlerstein | 9,0 a 20,0 | 5 | A única que foi ao enterro de Rolf. Ficou do outro lado da rua. |
| Hartmut Vogt | 46 | Mordomo | Solar Adlerstein | Solar Adlerstein | 2,0 a 4,5 | 3 | Pôs o jogador na rua no dia do enterro. Cobrou a palha do colchão. |
| Dona Isaura Montferrer | 39 | Comerciante de seda | Solar Montferrer | Solar Montferrer | 9,0 a 21,0 | 4 | Fala alto o preço das coisas. Paga bem por fofoca sobre as famílias antigas. |
| Hugo Montferrer | 20 | Filho perdulário | Solar Montferrer | Solar Montferrer | 6,0 a 18,0 | 3 | Joga na Corda Frouxa com nome falso. Todos sabem. Perde de propósito para fazer amigos. |
| Sir Guy de Valcroix | 47 | Cavaleiro falido | Solar Valcroix | Solar Valcroix | 0,5 a 4,0 | 4 | Penhorou a espada e anda com a bainha cheia de madeira. Ainda luta bem. |
| Juiz Eberhardt | 66 | Juiz | Paço Municipal | Casa do Juiz Eberhardt | 7,0 a 15,0 | 4 | Assinou 29 sentenças numa manhã. Dorme de vela acesa. |
| Niccolò Ferrante | 36 | Gerente do banco | Banco Ferrante | Banco Ferrante | 8,0 a 19,0 | 5 | Exilado da família por honestidade. Está se corrigindo. |
| Piero | 24 | Cambista | Banco Ferrante | Banco Ferrante | 1,0 a 2,5 | 3 | Reconhece moeda falsa pelo som. Tem um irmão preso na Gaiola. |
| Ulrich Holtz | 57 | Banqueiro | Casa Holtz & Irmãos | Casa Holtz & Irmãos | 7,0 a 15,0 | 4 | O mais velho. Trocou a fechadura do próprio quarto três vezes neste ano. |
| Jost Holtz | 49 | Banqueiro | Casa Holtz & Irmãos | Casa Holtz & Irmãos | 4,0 a 13,0 | 3 | Joga. Já empenhou a chave por uma noite e recuperou antes do almoço. |
| Veit Holtz | 41 | Banqueiro | Casa Holtz & Irmãos | Casa Holtz & Irmãos | 5,0 a 11,0 | 4 | Devoto. Dorme com a chave na mão e a mão no terço. |
| Goswin Rath | 54 | Burgomestre | Paço Municipal | Casa da Guilda dos Tecelões | 8,0 a 17,0 | 4 | Prometeu consertar o sino Irmtraud nas últimas quatro eleições. |
| Fiscal Krug | 43 | Fiscal da alfândega | Armazém da Alfândega | Estalagem da Ponte | 3,0 a 8,0 | 3 | Tem uma tabela de propinas mais organizada que a de impostos. |
| Bispo Adalbert | 62 | Bispo | Catedral de São Meinrado | Catedral de São Meinrado | 6,0 a 14,0 | 5 | Coleciona relíquias. Sabe que o santo tem onze dedos espalhados pelo reino. |
| Lutz | 33 | Sacristão | Catedral de São Meinrado | Catedral de São Meinrado | 0,3 a 0,9 | 2 | Tem medo dos corvos de pedra e fala com eles ao apagar as velas. |
| Mestre Wenzel | 48 | Mestre de obras | Catedral de São Meinrado | Carpintaria Zimmer | 2,0 a 4,5 | 2 | Neto do primeiro mestre. Não vai ver a torre pronta e já fez as pazes com isso. |
| Irmã Agnes | 50 | Enfermeira-mor | Convento e Hospital de Santa Clara | Convento e Hospital de Santa Clara | 0,0 a 0,2 | 2 | Largou um noivo e uma fortuna. Costura ferida melhor que o barbeiro e não denuncia. |
| Padre Tibo | 45 | Padre dos pobres | Capela de São Dimas | Capela de São Dimas | 0,1 a 0,4 | 1 | Foi batedor de carteira antes de ser padre. Confissão dele é a mais curta da cidade. |
| Viúva Grete Talg | 59 | Receptadora | Velas da Viúva Grete | Velas da Viúva Grete | 1,5 a 4,0 | 4 | Enterrou três maridos e derreteu as três alianças. |
| Pieter Talg | 28 | Capanga | Velas da Viúva Grete | Velas da Viúva Grete | 0,5 a 1,4 | 3 | Bom de porrete, péssimo de conta. Grete prefere assim. |
| Família Gerber | 40 | Curtidores | Curtume Gerber | Curtume Gerber | 1,5 a 3,5 | 1 | Pai, mãe e cinco filhos. Têm mais dinheiro que o vizinho e menos convites que o carrasco. |
| Luna Bader | 37 | Dona dos banhos | Casa de Banhos da Lua | Casa de Banhos da Lua | 2,0 a 5,0 | 3 | Ouve tudo por causa do eco. Não repete nada de graça. |
| Zacharias | 52 | Barbeiro-cirurgião | Casa de Banhos da Lua | Casa de Banhos da Lua | 0,8 a 2,0 | 2 | Arranca dente, sangra e corta cabelo com a mesma navalha e o mesmo sorriso. |
| Capitão Dressler | 41 | Capitão da Vigília | Quartel da Vigília e a Gaiola | Quartel da Vigília e a Gaiola | 3,0 a 7,0 | 5 | Prendeu Anselmo em 1419, quando era recruta. Não aceita suborno; aceita vingança. |
| Sargento Ines Falk | 34 | Sargento | Quartel da Vigília e a Gaiola | Quartel da Vigília e a Gaiola | 1,5 a 3,5 | 4 | Filha de ladrão. Persegue melhor que os outros porque pensa como o pai. |
| Vigia Bruno | 26 | Guarda | Quartel da Vigília e a Gaiola | Quartel da Vigília e a Gaiola | 0,5 a 1,5 | 3 | Entrou pela sopa. Olha para o outro lado por 5 penas, e treme. |
| Vigia Otto | 51 | Guarda do portão | Quartel da Vigília e a Gaiola | Quartel da Vigília e a Gaiola | 0,6 a 1,6 | 3 | Vinte anos no Portão da Prata. Sabe quem entrou, quando, e com que cara. |
| Hob | 60 | Coveiro | Cemitério dos Indigentes | Cemitério dos Indigentes | 0,2 a 0,8 | 1 | Enterrou Rolf e notou que as mãos do morto não eram de criado. |
| Marta Rossi | 36 | Cavalariça | Estrebaria Rossi | Estrebaria Rossi | 1,0 a 2,8 | 2 | Criou um potro na cozinha. Avisa de escolta por uma maçã e um favor. |
| Irmgard Wirt | 53 | Dona da estalagem | Estalagem da Ponte | Estalagem da Ponte | 2,5 a 6,0 | 3 | Escreve no livro de hóspedes até o que eles sonham. |
| Tia Caneca | 70 | Mendiga decana | Arco dos Mendigos | Arco dos Mendigos | 0,0 a 0,3 | 1 | Preside a guilda dos mendigos. Já foi atriz e ainda cobra ingresso. |
| Pulga | 10 | Menino de recados | Arco dos Mendigos | Arco dos Mendigos | 0,0 a 0,1 | 1 | Corre a cidade inteira em doze minutos. Conhece todos os telhados e tem medo de altura. |
| Rei Aldemar III | 64 | Rei | Castelo de Corvemburgo | Castelo de Corvemburgo | 0,0 a 0,0 | 5 | Está doente e a corte finge que não. À noite caminha sozinho pela torre velha. |
| Chanceler Ysolde | 44 | Chanceler | Castelo de Corvemburgo | Castelo de Corvemburgo | 10,0 a 22,0 | 5 | Governa de fato. Assina com a mão do rei e limpa a pena na manga dele. |
| Matthäus Probst | 57 | Ensaiador da Moeda | Casa da Moeda | Casa da Moeda | 4,0 a 9,0 | 4 | Notou que falta ouro nos corvins novos. Escreveu isso uma vez e queimou. |
| Mestre Hans | 45 | Carrasco | Quartel da Vigília e a Gaiola | Curtume Gerber | 1,0 a 3,0 | 2 | Educado, pontual, sozinho. Na taberna ele tem copo próprio e ninguém encosta. |
| Rosa Fass | 46 | Dona do Barril Furado | O Barril Furado | O Barril Furado | 0,8 a 2,5 | 2 | Já foi carregadora de barril. Expulsa bêbado no ombro e devolve a bolsa dele no dia seguinte, sem comentar o conteúdo. |
| Valentin, o Cego | 39 | Dono da adega | Adega do Cego | Adega do Cego | 1,5 a 4,0 | 3 | Usa venda nos olhos por marketing. Vê tudo, comenta pouco e cobra pela diferença. |
| Mirela Laute | 27 | Alaudista | Adega do Cego | Estalagem da Ponte | 0,6 a 2,0 | 2 | Compõe canções sobre crimes recentes. Se o jogador ficar famoso, ouve a própria história com o final errado. |
| Bertha Kohl | 58 | Verdureira da feira | Praça do Mercado (feira) | Mercado de Carne | 0,6 a 1,6 | 1 | Barraca de nabo e repolho há 40 anos. Joga verdura podre no pelourinho com pontaria lendária. |
| Jörg Hering | 44 | Peixeiro da feira | Praça do Mercado (feira) | O Barril Furado | 0,8 a 1,8 | 2 | Vende arenque salgado a cinco dias do mar e garante que é de ontem. |
| Salomé Tuch | 35 | Vendedora de panos | Praça do Mercado (feira) | Casa da Guilda dos Tecelões | 2,0 a 5,5 | 3 | Mede com o braço dela, que é mais curto que o da guilda. |
| Ciro de Bruges | 50 | Especiarias | Praça do Mercado (feira) | Estalagem da Ponte | 6,0 a 15,0 | 4 | Vende pimenta grão a grão. Dorme em cima do baú e viaja com dois primos grandes. |
| Irmão Melchior | 41 | Vendedor de relíquias | Praça do Mercado (feira) | Arco dos Mendigos | 0,5 a 3,0 | 2 | Tem o terceiro dedo mindinho de São Meinrado, com desconto. Não é irmão de nenhuma ordem. |
| Klara Messer | 38 | Cuteleira da feira | Praça do Mercado (feira) | Forja do Coxo | 1,2 a 3,5 | 3 | Irmã de Gunther. Vende faca e olha para as mãos de quem compra. |

## Rotinas

| Rotina | Dia |
| --- | --- |
| mentor | 0h casa; 8h feira; 10h casa; 17h em A Corda Frouxa; 22h casa |
| taberneiro noite | 3h casa; 10h feira; 11h trabalho |
| taberneiro dia | 0h casa; 6h feira; 8h trabalho; 22h casa |
| cozinha | 0h casa; 5h trabalho; 9h feira; 10h trabalho; 23h casa |
| loja | 0h casa; 7h igreja; 8h trabalho; 12h casa; 13h trabalho; 18h em Taberna do Ganso Gordo; 20h casa |
| loja noite | 1h casa; 9h trabalho; 19h casa; 20h trabalho |
| padeiro | 2h trabalho; 14h casa |
| ferreiro | 0h casa; 6h trabalho; 12h feira; 13h trabalho; 18h em Taberna do Ganso Gordo; 21h casa |
| nobre | 0h casa; 9h igreja; 10h praça; 12h casa; 15h trabalho; 18h casa |
| boemio | 3h casa; 13h praça; 17h em Casa de Banhos da Lua; 20h em A Corda Frouxa |
| criado | 0h casa; 6h trabalho; 9h feira; 11h trabalho |
| oficial | 0h casa; 7h trabalho; 12h feira; 13h trabalho; 17h casa |
| clero | 0h casa; 5h trabalho; 12h praça; 14h trabalho; 21h casa |
| capitao | 0h casa; 6h trabalho; 10h ronda; 13h trabalho; 20h ronda; 22h casa |
| guarda dia | 0h casa; 6h ronda; 18h em A Corda Frouxa; 20h casa |
| guarda noite | 0h ronda; 6h casa; 14h trabalho; 18h ronda |
| feirante | 0h casa; 6h trabalho; 16h em O Barril Furado; 19h casa |
| noturno | 0h beco; 4h casa; 14h feira; 17h trabalho |
| mendigo | 0h casa; 7h igreja; 10h feira; 19h casa |
| rei | 0h trabalho |

## Feira da Praça

| Barraca | Vendedor | À mostra |
| --- | --- | --- |
| Verduras | Bertha Kohl | Saco de nabos, Saquinho de sal |
| Pão | Hanne Brot | Pão de centeio |
| Queijo e embutido | gerado | Queijo curado, Presunto defumado |
| Peixe seco | Jörg Hering | Saquinho de sal |
| Aves vivas | gerado | só cenário |
| Vinho em jarro | gerado | Vinho comum |
| Panos | Salomé Tuch | Rolo de linho fino, Capa de lã, Camisa de linho |
| Roupas usadas | gerado | Camisa de linho, Sapatos de bico, Luvas de pelica |
| Fitas e fivelas | gerado | Fivelas de latão, Luvas de pelica |
| Especiarias | Ciro de Bruges | Pimenta em grão, Canela em pau, Açafrão |
| Facas | Klara Messer | Faca de cozinha |
| Panelas e louça | gerado | Fivelas de latão |
| Velas | Viúva Grete Talg | Maço de velas de cera, Bloco de cera de abelha |
| Relíquias "autênticas" | Irmão Melchior | Incenso, Relíquia falsa |
| Cestos e cordas | gerado | só cenário |
| Couro e bolsas | Família Gerber | Pele curtida, Luvas de pelica |

## Itens

| Item | Valor | Peso | Volume | Marcado |
| --- | --- | --- | --- | --- |
| Pão de centeio | 0,2 p | 0,8 kg | 2 L | não |
| Queijo curado | 1,5 p | 1 kg | 1,5 L | não |
| Presunto defumado | 6 p | 4 kg | 5 L | não |
| Saco de nabos | 1 p | 8 kg | 12 L | não |
| Saquinho de sal | 8 p | 1 kg | 1 L | não |
| Jarro de cerveja | 0,5 p | 2 kg | 2 L | não |
| Vinho comum | 2 p | 1,5 kg | 1,5 L | não |
| Vinho renano em jarro lacrado | 2,5 c | 2 kg | 2 L | não |
| Pimenta em grão | 4 c | 0,1 kg | 0,2 L | não |
| Açafrão | 9 c | 0,02 kg | 0,1 L | não |
| Canela em pau | 3,5 c | 0,1 kg | 0,3 L | não |
| Pão de açúcar | 3 c | 1 kg | 1,2 L | não |
| Camisa de linho | 5 p | 0,3 kg | 1 L | não |
| Capa de lã | 1,4 c | 1,5 kg | 4 L | não |
| Luvas de pelica | 1,2 c | 0,1 kg | 0,3 L | não |
| Sapatos de bico | 1 c | 0,6 kg | 2 L | não |
| Gibão de veludo | 9 c | 1,2 kg | 4 L | sim |
| Gola de arminho | 16 c | 0,6 kg | 3 L | sim |
| Rolo de seda | 14 c | 3 kg | 7 L | não |
| Rolo de linho fino | 2,8 c | 3 kg | 8 L | não |
| Barra de aço | 1,8 c | 3 kg | 0,5 L | não |
| Saco de pregos | 3 p | 2 kg | 0,6 L | não |
| Fivelas de latão | 7 p | 0,3 kg | 0,3 L | não |
| Colher de prata | 1,5 c | 0,04 kg | 0,1 L | sim |
| Caneca de prata | 8,5 c | 0,3 kg | 0,8 L | sim |
| Castiçal de prata | 19 c | 0,7 kg | 2 L | sim |
| Saleiro de prata | 16 c | 0,5 kg | 0,7 L | sim |
| Lingote de prata | 65 c | 2,5 kg | 0,3 L | sim |
| Anel de sinete | 12 c | 0,02 kg | 0,05 L | sim |
| Anel com granada | 15 c | 0,01 kg | 0,05 L | não |
| Broche esmaltado | 13 c | 0,04 kg | 0,1 L | não |
| Colar de pérolas | 32 c | 0,05 kg | 0,2 L | sim |
| Corrente de ouro | 30 c | 0,09 kg | 0,2 L | sim |
| Safira lapidada | 40 c | 0,01 kg | 0,05 L | não |
| Rubi | 48 c | 0,01 kg | 0,05 L | não |
| Pó de ouro em frasco | 22 c | 0,08 kg | 0,1 L | não |
| Coroa menor do rei | 900 c | 1,2 kg | 4 L | sim |
| Lingote de ouro | 280 c | 1 kg | 0,05 L | sim |
| Livro-razão | 6 c | 1,2 kg | 2 L | sim |
| Carta de crédito | 15 c | 0,02 kg | 0,1 L | sim |
| Escritura selada | 8 c | 0,05 kg | 0,3 L | sim |
| Planta da muralha | 7 c | 0,1 kg | 0,5 L | sim |
| Livro de horas iluminado | 60 c | 0,9 kg | 1 L | sim |
| Cálice de prata dourada | 33 c | 0,8 kg | 1,5 L | sim |
| Relicário de osso e cristal | 50 c | 1,5 kg | 3 L | sim |
| Incenso | 2,5 c | 0,2 kg | 0,4 L | não |
| Maço de velas de cera | 6 p | 1 kg | 1,5 L | não |
| Esmolas em farpas | 1,2 c | 0,6 kg | 0,3 L | não |
| Triaga em pote | 7 c | 0,3 kg | 0,4 L | não |
| Esponja soporífera | 3,5 c | 0,05 kg | 0,3 L | não |
| Almíscar | 11 c | 0,02 kg | 0,1 L | não |
| Unguento de feridas | 1,2 c | 0,2 kg | 0,3 L | não |
| Frasco de mercúrio | 4,5 c | 1,3 kg | 0,1 L | não |
| Taça de vidro veneziano | 14 c | 0,2 kg | 1,2 L | não |
| Espelho de mão | 9 c | 0,3 kg | 0,6 L | não |
| Tapeçaria enrolada | 42 c | 9 kg | 24 L | sim |
| Xadrez de marfim | 26 c | 1,5 kg | 3 L | sim |
| Astrolábio de latão | 38 c | 1,2 kg | 1,5 L | não |
| Alaúde | 6 c | 1 kg | 14 L | não |
| Ferramentas de ourives | 5,5 c | 1,5 kg | 2 L | não |
| Balança de precisão | 3 c | 0,8 kg | 1,5 L | não |
| Feixe de 3 gazuas | 8 p | 0,1 kg | 0,1 L | não |
| Bloco de cera de abelha | 2,2 c | 4 kg | 4 L | não |
| Dados viciados | 5 p | 0,02 kg | 0,05 L | não |
| Pele curtida | 9 p | 2 kg | 6 L | não |
| Cunho de moeda gasto | 24 c | 1,8 kg | 0,4 L | sim |
| Faca de cozinha | 4 p | 0,18 kg | 0,3 L | não |
| Relíquia falsa | 2 p | 0,05 kg | 0,1 L | não |
