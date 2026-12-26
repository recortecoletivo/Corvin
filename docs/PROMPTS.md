# Prompt para o Google AI Studio

Este arquivo tem o prompt principal e oito prompts de continuação. Mande um por vez e só passe ao próximo quando o critério de pronto do anterior estiver cumprido.

## Como usar

1. Crie um repositório vazio no seu GitHub e suba o conteúdo de `trinta-corvins-base.zip`.
2. No AI Studio, abra o modo **Build**, clique no **+** da caixa de texto e escolha **Import from GitHub**. A documentação do Google descreve esse caminho.
3. Confira se o jogo abre andando no beco. Se abrir, cole o **Prompt principal**.
4. Se a importação não funcionar, crie um app novo e tente anexar os arquivos da pasta `src` junto com o prompt principal. A documentação não confirma quais tipos de arquivo o Build aceita, então o GitHub é o caminho seguro.
5. Depois de cada etapa, teste, salve no GitHub e só então mande a próxima.

Se a IA quebrar algo que funcionava, volte a versão no GitHub em vez de pedir conserto em cima do erro.

## Prompt principal

```text
Você é engenheiro de jogos sênior, especialista em three.js, física e jogos em primeira pessoa. Vai continuar um protótipo que JÁ RODA chamado TRINTA CORVINS. Leia tudo antes de escrever código. Responda e escreva os textos do jogo em português do Brasil.

# 1. O JOGO
Primeira pessoa, ladrão numa cidade medieval murada, 1438. Combate direcional físico com ragdoll ativo. Visual low poly realista, dark fantasy pé no chão, renderizado em 360 linhas e ampliado sem suavizar, com PBR procedural. Referências de sensação: Standard Procedures (corpo físico, câmera no crânio, boneco de postura, tela pixelada), Exanima (arma só fere onde toca), Kingdom Come 2 (cidade e rotina), Skyrim (gazua), GTA VI (mochila que aparece na mão ao saquear).
O jogador é filho de um criado morto, sem teto e com dívidas herdadas. Primeiro objetivo: juntar 30 corvins (moeda de ouro) para uma semana de quarto na taberna A Corda Frouxa.
Seriedade: o ragdoll pode ser engraçado por acaso, nunca como piada. Nada de magia.

# 2. O QUE JÁ EXISTE (não reescreva, importe)
src/nucleo.ts    física testada: Corpo (17 partes, equilíbrio, cair, levantar, teleportar, bater, tropecar), Golpe, varrerLamina, dano, direcaoDoMouse, espelhar, resolverDefesa, Gazua, FECHADURA, raioDeRuido, taxaDeVisao
src/combate.ts   Lutador (6 golpes, guarda, IK dos braços, contato real da lâmina), Chute (tecla F), CHUTE_NO_ALVO, modeloEspada
src/escultura.ts pessoas esculpidas por campo de distância: rosto, cabelo, barba, mãos, roupa, malha, placa, tabardo. Tipo Visual controla tudo
src/pessoa.ts    Pessoa: malha presa nos 17 corpos físicos, passada procedural, dois níveis de detalhe
src/visual.ts    criarTela (360 linhas, oclusão, bloom, ACES, pontilhado), material() procedural, casa(), juntar(), malhas(), uvMundo()
src/mundo.ts     montarCidade (ruas, praça, canal, prédios, muralha, castelo, fonte, poço, feira, decoração, colisores), luzesPerto, caminho (A*)
src/decoracao.ts mais de 30 tipos de objeto: horta cercada, lampião, ponte, roda d'água, barril, carroça, toras, varal
src/hud.ts       boneco de postura com os colisores reais, roda de 6 direções, lista de comandos
src/dados.json   FONTE DA VERDADE: 38 lugares com porta, lore e recipientes; 70 NPCs com casa, trabalho, bolsa e rotina; itens, armas, armaduras, lojas, barracas, bairros, malha de caminhos
src/main.ts      laço principal mínimo
Se algum arquivo não estiver no projeto, pare e me peça. Não invente substituto.

# 3. REGRAS TÉCNICAS QUE NÃO PODEM SER QUEBRADAS
1. Versões fixas: three 0.186.1 e @dimforge/rapier3d-compat 0.21.0. O GTAOPass não existe no three 0.188.
2. TypeScript com Vite, sem framework no jogo. Se o ambiente exigir React, crie um único componente que monta o canvas em useEffect e chama iniciar(). Nada de estado React por quadro.
3. Física em passo fixo de 1/60 com acumulador. Desenho separado.
4. Ordem por passo: definir velDesejada e yaw, pessoa.animar, lutador.passo, chute.passo, corpo.passo, world.step, chute.contato, lutador.contato.
5. Dano só pelo contato da lâmina (varrerLamina) ou do pé. Proibido usar distância, cone ou caixa invisível para acertar.
6. Objeto do Rapier não é Vector3 nem Quaternion do three: copie com .copy() antes de passar para compose(), slerp() ou multiply().
7. Direção do golpe é a do atacante. Quem defende compara com espelhar(golpe).
8. Teleporte de pessoa só por corpo.teleportar().
9. Número de lugar, preço, NPC e recipiente vem de dados.json. Nunca duplique no código.
10. Eventos entre sistemas por um barramento simples (EventTarget): crime, itemRecolhido, horaMudou, missaoAvancou.
11. Metas: 60 quadros por segundo em placa de vídeo média, no máximo 14 corpos com física, 8 luzes pontuais, 400 chamadas de desenho. Junte geometria estática por bloco.
12. Sem recurso externo: nada de baixar modelo, textura, fonte ou som. Tudo procedural. Som por WebAudio.
13. Sem console.error e sem erro de tipo no build.

# 4. ESTILO VISUAL (mantenha o que está no projeto)
- Não troque criarTela, a paleta nem o pontilhado. Não aumente a resolução interna.
- Pessoa nova = Visual novo em escultura.ts com semente diferente. Rosto suave, roupa facetada. Proibido cabeça de esfera, braço de tubo ou mão de luva.
- Objeto novo: escala real, no mínimo 3 materiais, borda ou junta visível, função no lugar.
- Escala: pessoa 1,75 m, porta 1,95 x 0,95, mesa 0,75, assento 0,45, balcão 1,05, degrau 0,18 x 0,28, teto de casa pobre 2,2, de casa rica 2,9.
- Poeira, fumaça, faísca e lasca são quadrados translúcidos sem textura, virados para a câmera.
- Rua muda por bairro: o piso (pedra, cascalho ou terra) vem de dados.json. Toras só em rua de terra, meio enterradas.
- Sombra encostada no pé: não aumente shadow.bias.
- Luz quente dentro, fria fora. Interior à noite só com vela, lareira e janela.

# 5. CONTROLES
WASD andar 2,0 m/s; Shift correr 4,8; Ctrl agachar 1,3; Espaço pular ou levantar.
Botão esquerdo + arrastar arma o golpe, soltar desfere. Botão direito + arrastar defende. F chuta.
R saca a última arma ou guarda tudo e volta ao modo pacífico. 1 cinto, 2 costas. Mãos vazias + clique = modo punhos.
E interagir, falar, comprar; segurar E no saque recolhe tudo. Q furtar bolso ou roubar item na mira. V Olhar Atento. L lanterna. G larga a mochila. Tab mochila, M mapa, J diário.
A lista de comandos no canto direito muda conforme o contexto e mostra só o que serve naquele momento.

# 6. SISTEMAS
COMBATE. Inimigo usa a mesma classe Lutador e a mesma classe Chute do jogador. Ele arma o golpe por 0,35 a 0,7 s de forma visível, então o jogador lê a direção. Chance de escolher a guarda certa: vigia 35%, sargento 60%, Capa Negra 80%. Reação: 0,45, 0,32 e 0,22 s. Aparo (guarda certa há no máximo 0,18 s): sem dano, atacante aberto por 0,6 s. Bloqueio: passa 25% do impulso e gasta fôlego e condição. A roda mostra em vermelho, já espelhado, de onde vem o golpe. Mantém 1,2 a 1,6 m, circula, recua sem fôlego. No máximo 2 atacam ao mesmo tempo. Abaixo de 25 de vida, povo foge e vigia pede ajuda.
CHUTE. Já calibrado: quem chuta tem 30% menos chance de cair, quem leva tem 30% mais. Acrescente: quebra a guarda por 0,6 s, custa 18% de fôlego, empurra móvel solto, arromba porta de trinco simples em 3 chutes com ruído de 18 m. Inimigo chuta quando o jogador segura bloqueio por mais de 1,2 s.
VIDA. 100 pontos. Ferimento por parte: perna ferida reduz forcaPernas e manca; braço ferido baixa a guarda; cabeça embaça a tela. O boneco do HUD fica vermelho na parte ferida. Derrubado sem matar conta como inconsciente por 90 s.
FURTIVIDADE. Use taxaDeVisao e raioDeRuido. Suspeita de 0 a 100 por observador, linha de visão por raio, luz calculada pela tocha mais próxima e pelo sol. HUD: um olho que abre conforme a suspeita e uma onda de ruído no canto inferior esquerdo.
FURTO. Agachado, por trás, até 1 m, fora de 95 graus. Segurar Q aproxima a mão da bolsa pendurada no cinto do NPC. Anel com ponteiro: soltar na faixa clara. Faixa = 70 graus menos 11 por ponto de dificuldade. Errar por menos de 25 graus: desconfia. Mais que isso: grita e cria crime.
GAZUA. Use a classe Gazua. Tela de perto da fechadura em 3D, mouse gira a gazua, segurar D força o trinco, tremor e rangido quando trava, gazua quebra e o desgaste não volta.
RECIPIENTES E MOCHILA, à moda GTA VI. O jogador anda sem mochila na mão. Ao abrir arca, burra, gaveta, armário, saco, barril, colchão ou nicho, a mochila vem para a mão esquerda, a câmera inclina e os itens aparecem como objetos 3D dentro. Mirar mostra nome, valor, peso e volume. E pega: a mão direita vai até o item, leva à boca da mochila e solta, de 0,35 a 1,2 s conforme o tamanho. Segurar E recolhe tudo. Limite de litros e quilos; começa com 12 L e 10 kg. Acima de 70%, ruído +25% e velocidade -10%. O recipiente guarda o estado. Tampa aberta é prova. Cada tipo de recipiente tem modelo e tampa animada próprios, tempo e ruído em dados.json.
LÓGICA DO SAQUE. Só o que está na lista daquele lugar. "moedas" sorteia pela tabela moedas_por_nivel. "armas" e "armaduras" vêm do estoque da loja do lugar. Item marcado só vende na receptadora.
LOJA NO MESMO BALCÃO. Em tresmartelos, coxo, alfaiate e botica, cada item de lojas fica exposto no suporte indicado como objeto 3D. Mirar abre um cartão com nome, preço, condição e atributos e as opções [E] Comprar e [Q] Roubar. Comprar exige o dono a menos de 6 m e horário aberto. Roubar esvazia o suporte e cria crime se alguém vir; o dono percebe a falta na próxima passada.
CRIME. Evento com lugar, hora, tipo e descrição. Quente por 60 s. Guarda a até 45 m que vê, ouve ou é avisado vai inspecionar. Testemunha foge pela malha de caminhos até o guarda mais próximo e leva 3 s para contar; o jogador pode alcançar, subornar, ameaçar ou derrubar. Arca aberta, corpo e fechadura quebrada geram novo evento quando vistos. Procurado de 0 a 4 penas. Trocar de roupa reduz.
ROTINA. Relógio de 24 minutos por dia. Cada NPC segue rotinas[...]: T trabalho, C casa, M feira, G igreja mais próxima, B:lugar, R ronda, P praça, X beco. Anda por caminho(). A até 45 m do jogador tem corpo físico; mais longe só avança a posição na rota. Toque de recolher às 21h: sem lanterna acesa, guarda aborda.
CONDIÇÃO. 0 a 100 em arma e roupa. Abaixo de 40 perde desempenho, em 0 quebra. Conserto = 25% do valor x o que falta: ferreiro para metal, alfaiate para pano e couro.
ECONOMIA. 1 corvim = 10 penas = 100 farpas. Mostre "3 c 4 p". Receptadora paga 45%.
SALVAR. localStorage dentro de try/catch, ao dormir e ao trocar de missão.

# 7. HISTÓRIA DO PROTÓTIPO
Prólogo: o jogador acorda no Arco dos Mendigos com 6 penas. Tia Caneca manda procurar Anselmo.
Missão 1, O velho sem dedos: falar com Anselmo na cocheira. Ele conhecia o pai e insinua que ele não foi só criado. "Você tem as mãos do Rolf. Ele nunca te contou, contou?" "Sinto muito por ele, garoto. De verdade." "Preciso de uma mão. Alguém de confiança."
Missão 2, Mãos leves: juntar 10 corvins em furtos. Tutorial na feira com três alvos marcados. Anselmo fica com 3, devolve 7 e dá 3 gazuas.
Missão 3, O baú do Ganso: a arca ferrada está no fundo da cozinha do Ganso Gordo, atrás dos sacos de NABO. Tutorial de luz, ruído e gazua. Emil dorme na despensa e grita se acordar. A arca tem 16 corvins e uma caneca de prata. Anselmo fica com 4.
Missão 4, Trinta corvins: ao somar 30 corvins por QUALQUER meio, avança sozinha e marca A Corda Frouxa. Brida: "Trinta. Aqui não tem livro, não tem nome e não tem café." Entrega o quarto com cama (dormir e salvar), baú e rack para 4 armas.
Depois disso, jogo livre.

# 8. O QUE FAZER AGORA (só esta etapa)
1. Rode o projeto como está e confirme que anda, chuta (F), cai (H), levanta, saca a espada (R) e acerta um NPC nas seis direções.
2. Organize main.ts em: jogo.ts (laço), entrada.ts, relogio.ts, eventos.ts, npcs.ts, interacao.ts (mira com raio de 2,2 m e texto do que dá para fazer).
3. Faça os 70 NPCs do dados.json existirem com nome, Visual coerente com ofício, classe, idade e sexo, e rotina funcionando. Guarda usa malha, tabardo vinho e chapéu de ferro. Só 14 têm física ao mesmo tempo.
4. Faça UM vigia lutar com o jogador usando Lutador e Chute, com arma visível, roda mostrando o perigo, guarda, bloqueio, aparo e as chances acima.
5. Coloque vida, ferimento por parte e o boneco vermelho no HUD.
6. Crie um modo de teste com ?teste=luta que põe o jogador na praça contra um vigia.

PRONTO QUANDO: a luta contra o vigia dura de 10 a 40 s, dá para ganhar lendo a direção, dá para derrubar com chute depois de cansar o oponente, ninguém atravessa parede e o jogo mantém 60 quadros na praça.

Ao terminar, liste o que ficou pronto, o que ficou faltando e como testar. Não comece a etapa seguinte. Se algo do pedido for inviável, diga antes de simplificar.
```

## Continuação 1: interiores e recipientes

```text
Etapa 2. Construa por dentro A Corda Frouxa, o Ganso Gordo e a cocheira de Anselmo, com base em interior, acesso e recipientes de dados.json. Passe esses ids em "pular" de montarCidade e monte o prédio com paredes de 0,25 m, porta que abre no eixo, escada de verdade e andares.
Cada cômodo com 25 a 40 objetos que façam sentido: Ganso com salão de mesas de cavalete, barris em suporte, cozinha com fogão de pedra e espeto, sacos de nabo escondendo a arca ferrada, despensa, quartos. Corda Frouxa com fumaça, três saídas, alçapão para a Cova e o quarto do jogador com janela para o telhado.
Implemente todos os 17 tipos de recipiente com modelo e tampa animada, a mochila na mão esquerda e o saque item por item descrito na seção 6. Guarde o estado de cada recipiente.
PRONTO QUANDO: dá para entrar no Ganso pela porta da frente, abrir a arca, ver os itens dentro, pegar um por um e sair com a mochila cheia fazendo mais barulho.
```

## Continuação 2: furto, gazua, luz e ruído

```text
Etapa 3. Implemente furto de bolso, tela da gazua, suspeita por observador, luz, ruído e o Olhar Atento, conforme a seção 6. Bolsa, chave e joia são objetos visíveis no NPC. Guarda e testemunha viram a cabeça para o que chamou atenção antes de andar. Mostre no HUD o olho e a onda de ruído.
Portas: fechadura conforme o valor do lugar. Taberna e estalagem só com a porta da frente aberta.
PRONTO QUANDO: de roupa leve, agachado e à noite, dá para atravessar a cozinha do Ganso com Emil dormindo; de armadura pesada, ele acorda.
```

## Continuação 3: crime, testemunhas e Vigília

```text
Etapa 4. Implemente eventos de crime de 60 s, testemunha que foge e denuncia, inspeção, rastro, cartaz de 0 a 4 penas, abordagem, multa, prisão na Gaiola com fuga pelo ralo, suborno e santuário na Capela de São Dimas. Patrulhas: ronda pela malha de caminhos, guarda de porta e guarda pessoal de nobre. Toque de recolher às 21h com lanterna.
PRONTO QUANDO: um furto malfeito na feira gera grito, testemunha correndo, guarda chegando ao local e o jogador conseguindo escapar trocando de rua e de roupa.
```

## Continuação 4: missões do prólogo à 4

```text
Etapa 5. Implemente diálogo com duas a quatro respostas curtas, diário, marcador discreto no mapa e as missões da seção 7. A missão 4 observa o total de dinheiro e avança por qualquer caminho. Quarto com cama, baú e rack de 4 armas. Dormir passa o tempo, recupera vida e salva. Aluguel de 30 corvins a cada 7 dias.
PRONTO QUANDO: uma pessoa nova consegue ir do Arco dos Mendigos ao quarto da Corda Frouxa em 30 a 50 minutos sem ajuda.
```

## Continuação 5: lojas, receptação e condição

```text
Etapa 6. Construa por dentro Forja dos Três Martelos, Agulha & Dedal, Botica do Grifo Verde e Velas da Viúva Grete. Mercadoria exposta como objeto 3D nos suportes indicados em lojas, com o cartão [E] Comprar e [Q] Roubar. Todas as armas e armaduras de dados.json com modelo próprio, vestidas no corpo e com peso, ruído e proteção. Condição, conserto, melhoria de mochila na alfaiataria (20 L, 30 L, 42 L e 42 L com fundo falso) e receptação com três batidas depois das 20h.
As 16 barracas da feira vendem e podem ser furtadas do mesmo jeito.
PRONTO QUANDO: a mesma espada pode ser comprada de dia ou roubada à noite, e os dois caminhos têm consequência.
```

## Continuação 6: armas de longe, punhos e dois inimigos

```text
Etapa 7. Arco, besta, funda, faca de arremesso e pedra que distrai, todos com projétil físico e contato real. Modo de punhos com as seis direções. Mangual, lança e alabarda com pegada de duas mãos e curva própria pela inércia. Luta contra dois inimigos com turno de ataque. A Cova com aposta contra Kasimir.
PRONTO QUANDO: cada arma se sente diferente de olhos fechados, só pelo tempo de saída, alcance e recuperação.
```

## Continuação 7: lugares ricos

```text
Etapa 8. Construa por dentro A Pega Dourada, Solar Adlerstein, Casa Holtz (cofre de três chaves) e o Castelo (portão, pátio, salão, torre do tesouro). Dificuldade pelo nível em dados.json. Fonte dos Dois Corvos com água animada. Rei Aldemar caminhando à noite na torre velha. O castelo é a parte mais difícil do jogo: Capas Negras em turnos, cães no pátio à noite e entrada pelo escoadouro da cozinha.
PRONTO QUANDO: existem pelo menos três caminhos diferentes para entrar em cada um.
```

## Continuação 8: acabamento

```text
Etapa 9. Som procedural por WebAudio: passos por piso, metal, martelo em três ritmos, sino rachado, porco, reza, água, ruído abafado quando ferido. Chuva e névoa. Água do canal e poças com reflexo. Fumaça nas chaminés em quadrados. Menu com sensibilidade, balanço da câmera, resolução interna (360 ou 540), qualidade de sombra e legenda. Perfil de desempenho e correção do que passar do orçamento.
PRONTO QUANDO: 60 quadros na praça ao meio-dia numa placa média e nenhum erro no console em 20 minutos de jogo.
```

## Se der errado

| Sintoma | O que mandar |
| --- | --- |
| Pessoa cai sozinha ou treme | "Volte nucleo.ts à versão original. Não altere Corpo. O problema está em quem chama." |
| Golpe atravessa ou acerta de longe | "Dano só por varrerLamina. Remova qualquer checagem por distância." |
| Braço ou malha some | "Copie posição e rotação do Rapier com .copy() antes de compose()." |
| Defesa parece invertida | "Compare a guarda com espelhar(golpe), não com o golpe." |
| Tela borrada ou lisa demais | "Restaure criarTela com 360 linhas e image-rendering: pixelated." |
| Queda de quadros | "Junte geometria estática por bloco, limite a 14 corpos físicos e 8 luzes." |
| Erro no GTAOPass | "Fixe three em 0.186.1." |
| Resposta cortada no meio | "Continue exatamente de onde parou, sem repetir arquivo." |
