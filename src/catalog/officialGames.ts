import type { GameGroupRow, GameRow, GameVersionRow } from '../db/local';
import { db } from '../db/local';
import type { CarouselGame } from '../ui/GameCarousel';
import type { SpriteSet } from './sprites';

export interface GameVisualMeta {
  generation: number | null;
  consoleLabel: string;
  spriteSet: SpriteSet;
  gradient: [string, string];
  accent: string;
  mascotIds: number[];
}

export const OFFICIAL_GAME_GROUPS: GameGroupRow[] = [
  { id: 'bb3dfcca-4258-5d6b-92bf-40d614d9aa50', name: 'Generación I', generation: 1, sort_order: 0, theme: { accent: '#e53935' } },
  { id: 'c22ee324-2f6a-593d-9f53-f9475ed2f422', name: 'Generación II', generation: 2, sort_order: 10, theme: { accent: '#fbc02d' } },
  { id: '0eaabebc-5206-5e07-9315-c806cbd8a21a', name: 'Generación III', generation: 3, sort_order: 20, theme: { accent: '#1e88e5' } },
  { id: '74266240-6f28-5e9b-8f40-1177d4fbe399', name: 'Generación III · Remakes', generation: 3, sort_order: 30, theme: { accent: '#ef6c00' } },
  { id: 'd3218a9d-4faf-5470-bc71-30baab223641', name: 'Generación IV', generation: 4, sort_order: 40, theme: { accent: '#8e8ec9' } },
  { id: '8f7e8eb7-4745-5fa7-9d84-b21b1b77735a', name: 'Generación IV · Remakes', generation: 4, sort_order: 50, theme: { accent: '#c9a227' } },
  { id: '433125b2-0fe6-5970-83b1-d94f0d0fa74d', name: 'Generación V', generation: 5, sort_order: 60, theme: { accent: '#455a64' } },
  { id: 'b614f798-a28c-59b0-9296-132eb76ce593', name: 'Generación VI', generation: 6, sort_order: 70, theme: { accent: '#3949ab' } },
  { id: 'a7f96fe5-4f3b-5e06-8567-ad7938bb05f0', name: 'Generación VI · Remakes', generation: 6, sort_order: 80, theme: { accent: '#d81b60' } },
  { id: '71f6cadc-2c3a-5a95-9410-927bdd1c78bb', name: 'Generación VII', generation: 7, sort_order: 90, theme: { accent: '#fb8c00' } },
  { id: '51dac7e9-3d68-5bd2-a491-ee99a52ff6c0', name: 'Generación VII · Remakes', generation: 7, sort_order: 100, theme: { accent: '#fdd835' } },
  { id: 'c9bfc68e-f44a-5d8c-9238-4cd7ea93ea9b', name: 'Generación VIII', generation: 8, sort_order: 110, theme: { accent: '#00acc1' } },
  { id: '39e362cd-564b-54e0-8c2c-5dfed0969a15', name: 'Generación VIII · Remakes', generation: 8, sort_order: 120, theme: { accent: '#7e57c2' } },
  { id: 'fac1e4ca-983a-5d96-b77f-1e8909ae61dd', name: 'Generación IX', generation: 9, sort_order: 130, theme: { accent: '#c62828' } },
  { id: '96913780-2988-51e9-bf70-067e77df835d', name: 'Hackroms y fangames', generation: null, sort_order: 140, theme: { accent: '#546e7a' } },
];

export const OFFICIAL_GAMES: GameRow[] = [
  { id: '4e64240a-4743-5737-a0e1-336bd78ecfac', group_id: 'bb3dfcca-4258-5d6b-92bf-40d614d9aa50', name: 'Pokémon Rojo / Azul', kind: 'main', cover_url: null },
  { id: '055b303b-0560-5c7c-bcc9-2c0f5aec4d05', group_id: 'bb3dfcca-4258-5d6b-92bf-40d614d9aa50', name: 'Pokémon Amarillo', kind: 'main', cover_url: null },
  { id: '6be31b45-05ae-5d60-a064-bb2c4cb3391a', group_id: 'c22ee324-2f6a-593d-9f53-f9475ed2f422', name: 'Pokémon Oro / Plata', kind: 'main', cover_url: null },
  { id: 'd371d498-7aac-51d3-86ac-391786054997', group_id: 'c22ee324-2f6a-593d-9f53-f9475ed2f422', name: 'Pokémon Cristal', kind: 'main', cover_url: null },
  { id: '3550220d-ab5f-5ee0-88e5-1979c3af7aeb', group_id: '0eaabebc-5206-5e07-9315-c806cbd8a21a', name: 'Pokémon Rubí / Zafiro', kind: 'main', cover_url: null },
  { id: 'ed0ae63f-80ee-59ce-99f6-d31ca402f5b1', group_id: '0eaabebc-5206-5e07-9315-c806cbd8a21a', name: 'Pokémon Esmeralda', kind: 'main', cover_url: null },
  { id: '3ae9f868-07ee-5998-86ab-48b18faacfe4', group_id: '74266240-6f28-5e9b-8f40-1177d4fbe399', name: 'Pokémon Rojo Fuego / Verde Hoja', kind: 'remake', cover_url: null },
  { id: '14058517-0abe-5256-a4b5-534069a965b2', group_id: 'd3218a9d-4faf-5470-bc71-30baab223641', name: 'Pokémon Diamante / Perla', kind: 'main', cover_url: null },
  { id: '002b52fc-4f25-5d6c-b5b6-829dda75735c', group_id: 'd3218a9d-4faf-5470-bc71-30baab223641', name: 'Pokémon Platino', kind: 'main', cover_url: null },
  { id: '4ae8af93-1e3d-5352-9015-8bb07e6d3ab3', group_id: '8f7e8eb7-4745-5fa7-9d84-b21b1b77735a', name: 'Pokémon HeartGold / SoulSilver', kind: 'remake', cover_url: null },
  { id: 'e8d20aa4-b789-5fd8-8a5c-577f5fe120b1', group_id: '433125b2-0fe6-5970-83b1-d94f0d0fa74d', name: 'Pokémon Negro / Blanco', kind: 'main', cover_url: null },
  { id: '075c34de-a38c-5c9c-a3b2-f665fa969598', group_id: '433125b2-0fe6-5970-83b1-d94f0d0fa74d', name: 'Pokémon Negro 2 / Blanco 2', kind: 'main', cover_url: null },
  { id: 'a8153513-2969-57e3-be2b-70dd813bc54a', group_id: 'b614f798-a28c-59b0-9296-132eb76ce593', name: 'Pokémon X / Y', kind: 'main', cover_url: null },
  { id: '0fb5ed21-12a9-532f-b960-7e5afcbe0f10', group_id: 'a7f96fe5-4f3b-5e06-8567-ad7938bb05f0', name: 'Pokémon Rubí Omega / Zafiro Alfa', kind: 'remake', cover_url: null },
  { id: '96a5adb7-3e0c-5bae-9ee0-728cfa8a23ad', group_id: '71f6cadc-2c3a-5a95-9410-927bdd1c78bb', name: 'Pokémon Sol / Luna', kind: 'main', cover_url: null },
  { id: '8d3ebda9-d27f-5007-8571-388800f1cb03', group_id: '71f6cadc-2c3a-5a95-9410-927bdd1c78bb', name: 'Pokémon Ultrasol / Ultraluna', kind: 'main', cover_url: null },
  { id: 'b33a9d18-7b6f-5c32-8558-f73114b1586c', group_id: '51dac7e9-3d68-5bd2-a491-ee99a52ff6c0', name: "Pokémon Let's Go, Pikachu! / Eevee!", kind: 'remake', cover_url: null },
  { id: 'b04c03fd-a7f3-53fc-80dd-410b17604b05', group_id: 'c9bfc68e-f44a-5d8c-9238-4cd7ea93ea9b', name: 'Pokémon Espada / Escudo', kind: 'main', cover_url: null },
  { id: '2d36f2cb-6638-51de-9b02-3ab141ec0c55', group_id: 'c9bfc68e-f44a-5d8c-9238-4cd7ea93ea9b', name: 'Leyendas Pokémon: Arceus', kind: 'spinoff', cover_url: null },
  { id: 'b3632171-cbd5-54f8-a855-871a8e569659', group_id: '39e362cd-564b-54e0-8c2c-5dfed0969a15', name: 'Pokémon Diamante Brillante / Perla Reluciente', kind: 'remake', cover_url: null },
  { id: '8f71d58d-78a4-5f96-9ead-0aa789a3a9d2', group_id: 'fac1e4ca-983a-5d96-b77f-1e8909ae61dd', name: 'Pokémon Escarlata / Púrpura', kind: 'main', cover_url: null },
  { id: 'fe9111a6-dc3a-5212-a2c6-6ae9515c39b5', group_id: 'fac1e4ca-983a-5d96-b77f-1e8909ae61dd', name: 'Leyendas Pokémon: Z-A', kind: 'spinoff', cover_url: null },
  // Hackroms y fangames populares
  { id: 'hr-usum-expanded', group_id: '96913780-2988-51e9-bf70-067e77df835d', name: 'USUM Expanded', kind: 'hackrom', cover_url: null },
  { id: 'hr-radical-red', group_id: '96913780-2988-51e9-bf70-067e77df835d', name: 'Pokémon Radical Red', kind: 'hackrom', cover_url: null },
  { id: 'hr-renegade-platinum', group_id: '96913780-2988-51e9-bf70-067e77df835d', name: 'Pokémon Renegade Platinum', kind: 'hackrom', cover_url: null },
  { id: 'hr-blaze-black-2', group_id: '96913780-2988-51e9-bf70-067e77df835d', name: 'Blaze Black 2 / Volt White 2', kind: 'hackrom', cover_url: null },
  { id: 'hr-inclement-emerald', group_id: '96913780-2988-51e9-bf70-067e77df835d', name: 'Pokémon Inclement Emerald', kind: 'hackrom', cover_url: null },
  { id: 'fg-anil', group_id: '96913780-2988-51e9-bf70-067e77df835d', name: 'Pokémon Añil', kind: 'fangame', cover_url: null },
];

export const OFFICIAL_GAME_VERSIONS: GameVersionRow[] = [
  { id: 'dc87ac83-4d2a-52fc-8552-9fa26e0b28aa', game_id: '4e64240a-4743-5737-a0e1-336bd78ecfac', label: 'Rojo', features: { sprite_set: 'red-blue', generation: 1, abilities: false, natures: false, tera: false }, sort_order: 0 },
  { id: '032d6134-8fb5-548d-ab1c-e407e5157fae', game_id: '4e64240a-4743-5737-a0e1-336bd78ecfac', label: 'Azul', features: { sprite_set: 'red-blue', generation: 1, abilities: false, natures: false, tera: false }, sort_order: 1 },
  { id: 'f60f6af2-264d-5f9d-813b-11813cbc5c20', game_id: '055b303b-0560-5c7c-bcc9-2c0f5aec4d05', label: 'Amarillo', features: { sprite_set: 'yellow', generation: 1, abilities: false, natures: false, tera: false }, sort_order: 10 },
  { id: 'ea622ae5-56e1-5484-a491-a9fc9629ec97', game_id: '6be31b45-05ae-5d60-a064-bb2c4cb3391a', label: 'Oro', features: { sprite_set: 'gold', generation: 2, abilities: false, natures: false, tera: false }, sort_order: 20 },
  { id: 'f502e852-46d4-5987-8915-81e739245c40', game_id: '6be31b45-05ae-5d60-a064-bb2c4cb3391a', label: 'Plata', features: { sprite_set: 'silver', generation: 2, abilities: false, natures: false, tera: false }, sort_order: 21 },
  { id: '6ff94d14-7293-5459-9bd6-25cf842cd0af', game_id: 'd371d498-7aac-51d3-86ac-391786054997', label: 'Cristal', features: { sprite_set: 'crystal', generation: 2, abilities: false, natures: false, tera: false }, sort_order: 30 },
  { id: 'e4ea4466-ffce-5946-91c2-e909363a84af', game_id: '3550220d-ab5f-5ee0-88e5-1979c3af7aeb', label: 'Rubí', features: { sprite_set: 'ruby-sapphire', generation: 3, abilities: true, natures: true, tera: false }, sort_order: 40 },
  { id: '09b21a14-dd50-57cc-9846-78b0df024251', game_id: '3550220d-ab5f-5ee0-88e5-1979c3af7aeb', label: 'Zafiro', features: { sprite_set: 'ruby-sapphire', generation: 3, abilities: true, natures: true, tera: false }, sort_order: 41 },
  { id: '7d7568bb-0c99-5a55-8b54-2e00dbcbd606', game_id: 'ed0ae63f-80ee-59ce-99f6-d31ca402f5b1', label: 'Esmeralda', features: { sprite_set: 'emerald', generation: 3, abilities: true, natures: true, tera: false }, sort_order: 50 },
  { id: '02efa6d3-a824-5961-a3b0-f48ebfd19a8a', game_id: '3ae9f868-07ee-5998-86ab-48b18faacfe4', label: 'Rojo Fuego', features: { sprite_set: 'firered-leafgreen', generation: 3, abilities: true, natures: true, tera: false }, sort_order: 60 },
  { id: '6d754d60-0241-51d4-9c6a-e356f4fcd56f', game_id: '3ae9f868-07ee-5998-86ab-48b18faacfe4', label: 'Verde Hoja', features: { sprite_set: 'firered-leafgreen', generation: 3, abilities: true, natures: true, tera: false }, sort_order: 61 },
  { id: '4f4619a2-6ca9-558a-ac3e-f578ec23e1cc', game_id: '14058517-0abe-5256-a4b5-534069a965b2', label: 'Diamante', features: { sprite_set: 'diamond-pearl', generation: 4, abilities: true, natures: true, tera: false }, sort_order: 70 },
  { id: '5614bd45-7e72-538e-b72b-87d2be05e4f2', game_id: '14058517-0abe-5256-a4b5-534069a965b2', label: 'Perla', features: { sprite_set: 'diamond-pearl', generation: 4, abilities: true, natures: true, tera: false }, sort_order: 71 },
  { id: '1931c8b9-6f68-572d-9354-933874558cd4', game_id: '002b52fc-4f25-5d6c-b5b6-829dda75735c', label: 'Platino', features: { sprite_set: 'platinum', generation: 4, abilities: true, natures: true, tera: false }, sort_order: 80 },
  { id: '93eb4503-b952-5c5a-bfb5-cf2bf1f7ea2f', game_id: '4ae8af93-1e3d-5352-9015-8bb07e6d3ab3', label: 'HeartGold', features: { sprite_set: 'heartgold-soulsilver', generation: 4, abilities: true, natures: true, tera: false }, sort_order: 90 },
  { id: '82a8f6bf-3090-542d-aaef-3cc94db3a45f', game_id: '4ae8af93-1e3d-5352-9015-8bb07e6d3ab3', label: 'SoulSilver', features: { sprite_set: 'heartgold-soulsilver', generation: 4, abilities: true, natures: true, tera: false }, sort_order: 91 },
  { id: 'b46dda0e-625b-5d02-b0c5-7941afc77f8c', game_id: 'e8d20aa4-b789-5fd8-8a5c-577f5fe120b1', label: 'Negro', features: { sprite_set: 'black-white', generation: 5, abilities: true, natures: true, tera: false }, sort_order: 100 },
  { id: '26746fe4-4777-582a-b6d5-876a7fce6440', game_id: 'e8d20aa4-b789-5fd8-8a5c-577f5fe120b1', label: 'Blanco', features: { sprite_set: 'black-white', generation: 5, abilities: true, natures: true, tera: false }, sort_order: 101 },
  { id: '5b6adad1-417b-59cf-b7b6-ccde833650c7', game_id: '075c34de-a38c-5c9c-a3b2-f665fa969598', label: 'Negro 2', features: { sprite_set: 'black-white', generation: 5, abilities: true, natures: true, tera: false }, sort_order: 110 },
  { id: '2f2b5c4a-3baa-53f0-b56f-71aaafa12dc1', game_id: '075c34de-a38c-5c9c-a3b2-f665fa969598', label: 'Blanco 2', features: { sprite_set: 'black-white', generation: 5, abilities: true, natures: true, tera: false }, sort_order: 111 },
  { id: '71409406-e58c-5aba-bf67-92c72bb45914', game_id: 'a8153513-2969-57e3-be2b-70dd813bc54a', label: 'X', features: { sprite_set: 'x-y', generation: 6, abilities: true, natures: true, tera: false }, sort_order: 120 },
  { id: '3ea93087-a49a-514c-a097-18425a282da2', game_id: 'a8153513-2969-57e3-be2b-70dd813bc54a', label: 'Y', features: { sprite_set: 'x-y', generation: 6, abilities: true, natures: true, tera: false }, sort_order: 121 },
  { id: '0afeafbc-c2e3-5ee9-8ca1-41366b62faa2', game_id: '0fb5ed21-12a9-532f-b960-7e5afcbe0f10', label: 'Rubí Omega', features: { sprite_set: 'x-y', generation: 6, abilities: true, natures: true, tera: false }, sort_order: 130 },
  { id: 'e4c4110f-654d-5daa-b642-e00ade110809', game_id: '0fb5ed21-12a9-532f-b960-7e5afcbe0f10', label: 'Zafiro Alfa', features: { sprite_set: 'x-y', generation: 6, abilities: true, natures: true, tera: false }, sort_order: 131 },
  { id: '6ff3ec65-c309-5507-bd04-208fce224e3e', game_id: '96a5adb7-3e0c-5bae-9ee0-728cfa8a23ad', label: 'Sol', features: { sprite_set: 'home', generation: 7, abilities: true, natures: true, tera: false }, sort_order: 140 },
  { id: '6cc449c3-4023-5687-a3d3-b21fda696c38', game_id: '96a5adb7-3e0c-5bae-9ee0-728cfa8a23ad', label: 'Luna', features: { sprite_set: 'home', generation: 7, abilities: true, natures: true, tera: false }, sort_order: 141 },
  { id: 'fcdb3376-1830-52e1-bd5b-6da3ae171cb2', game_id: '8d3ebda9-d27f-5007-8571-388800f1cb03', label: 'Ultrasol', features: { sprite_set: 'home', generation: 7, abilities: true, natures: true, tera: false }, sort_order: 150 },
  { id: '4c016759-d341-570c-b862-52adede1fa1c', game_id: '8d3ebda9-d27f-5007-8571-388800f1cb03', label: 'Ultraluna', features: { sprite_set: 'home', generation: 7, abilities: true, natures: true, tera: false }, sort_order: 151 },
  { id: 'a7f6eefd-9a88-59de-802a-b8c0a2550faa', game_id: 'b33a9d18-7b6f-5c32-8558-f73114b1586c', label: "Let's Go, Pikachu!", features: { sprite_set: 'home', generation: 7, abilities: false, natures: true, tera: false }, sort_order: 160 },
  { id: '9ec265d3-9563-5de5-bcbb-c4ec7048f24a', game_id: 'b33a9d18-7b6f-5c32-8558-f73114b1586c', label: "Let's Go, Eevee!", features: { sprite_set: 'home', generation: 7, abilities: false, natures: true, tera: false }, sort_order: 161 },
  { id: '06ab55c9-46da-5cc4-89e7-2655ddfe92ad', game_id: 'b04c03fd-a7f3-53fc-80dd-410b17604b05', label: 'Espada', features: { sprite_set: 'home', generation: 8, abilities: true, natures: true, tera: false }, sort_order: 170 },
  { id: '55dc3ded-66a8-58cd-b048-0d3a2802a107', game_id: 'b04c03fd-a7f3-53fc-80dd-410b17604b05', label: 'Escudo', features: { sprite_set: 'home', generation: 8, abilities: true, natures: true, tera: false }, sort_order: 171 },
  { id: '08f05e41-3aea-5a60-a3e0-ae8e8391d5a5', game_id: '2d36f2cb-6638-51de-9b02-3ab141ec0c55', label: 'Arceus', features: { sprite_set: 'home', generation: 8, abilities: false, natures: true, tera: false }, sort_order: 180 },
  { id: '086a14ec-8d8d-56f9-95e7-ab2cd433219e', game_id: 'b3632171-cbd5-54f8-a855-871a8e569659', label: 'Diamante Brillante', features: { sprite_set: 'home', generation: 8, abilities: true, natures: true, tera: false }, sort_order: 190 },
  { id: 'd300c9ce-064b-507a-9bd3-69c9ef60a889', game_id: 'b3632171-cbd5-54f8-a855-871a8e569659', label: 'Perla Reluciente', features: { sprite_set: 'home', generation: 8, abilities: true, natures: true, tera: false }, sort_order: 191 },
  { id: '986abcb1-842c-588b-a6b8-c30089038575', game_id: '8f71d58d-78a4-5f96-9ead-0aa789a3a9d2', label: 'Escarlata', features: { sprite_set: 'home', generation: 9, abilities: true, natures: true, tera: true }, sort_order: 200 },
  { id: '47b29f8e-e940-5ca0-a1a4-4ca4c15ccc33', game_id: '8f71d58d-78a4-5f96-9ead-0aa789a3a9d2', label: 'Púrpura', features: { sprite_set: 'home', generation: 9, abilities: true, natures: true, tera: true }, sort_order: 201 },
  { id: '01a26b8f-7795-5ec1-b94e-6cfb608da277', game_id: 'fe9111a6-dc3a-5212-a2c6-6ae9515c39b5', label: 'Z-A', features: { sprite_set: 'home', generation: 9, abilities: true, natures: true, tera: false }, sort_order: 210 },
  // Versiones hackroms y fangames
  { id: 'hr-usum-expanded-us', game_id: 'hr-usum-expanded', label: 'Ultrasol Expanded', features: { sprite_set: 'home', generation: 7, abilities: true, natures: true, tera: false }, sort_order: 300 },
  { id: 'hr-usum-expanded-um', game_id: 'hr-usum-expanded', label: 'Ultraluna Expanded', features: { sprite_set: 'home', generation: 7, abilities: true, natures: true, tera: false }, sort_order: 301 },
  { id: 'hr-radical-red-v', game_id: 'hr-radical-red', label: 'Radical Red', features: { sprite_set: 'firered-leafgreen', generation: 3, abilities: true, natures: true, tera: false }, sort_order: 310 },
  { id: 'hr-renegade-platinum-v', game_id: 'hr-renegade-platinum', label: 'Renegade Platinum', features: { sprite_set: 'platinum', generation: 4, abilities: true, natures: true, tera: false }, sort_order: 320 },
  { id: 'hr-bb2-vw2-bb', game_id: 'hr-blaze-black-2', label: 'Blaze Black 2', features: { sprite_set: 'black-white', generation: 5, abilities: true, natures: true, tera: false }, sort_order: 330 },
  { id: 'hr-bb2-vw2-vw', game_id: 'hr-blaze-black-2', label: 'Volt White 2', features: { sprite_set: 'black-white', generation: 5, abilities: true, natures: true, tera: false }, sort_order: 331 },
  { id: 'hr-inclement-emerald-v', game_id: 'hr-inclement-emerald', label: 'Inclement Emerald', features: { sprite_set: 'emerald', generation: 3, abilities: true, natures: true, tera: false }, sort_order: 340 },
  { id: 'fg-anil-v', game_id: 'fg-anil', label: 'Pokémon Añil', features: { sprite_set: 'home', generation: 9, abilities: true, natures: true, tera: false }, sort_order: 350 },
];

export const GAME_VISUALS: Record<string, GameVisualMeta> = {
  '4e64240a-4743-5737-a0e1-336bd78ecfac': { generation: 1, consoleLabel: 'Game Boy · Gen 1', spriteSet: 'red-blue', gradient: ['#dc2626', '#1d4ed8'], accent: '#e53935', mascotIds: [6, 9] },
  '055b303b-0560-5c7c-bcc9-2c0f5aec4d05': { generation: 1, consoleLabel: 'Game Boy · Gen 1', spriteSet: 'yellow', gradient: ['#eab308', '#ca8a04'], accent: '#eab308', mascotIds: [25] },
  '6be31b45-05ae-5d60-a064-bb2c4cb3391a': { generation: 2, consoleLabel: 'GB Color · Gen 2', spriteSet: 'gold', gradient: ['#d97706', '#64748b'], accent: '#d97706', mascotIds: [250, 249] },
  'd371d498-7aac-51d3-86ac-391786054997': { generation: 2, consoleLabel: 'GB Color · Gen 2', spriteSet: 'crystal', gradient: ['#06b6d4', '#1e40af'], accent: '#06b6d4', mascotIds: [245] },
  '3550220d-ab5f-5ee0-88e5-1979c3af7aeb': { generation: 3, consoleLabel: 'GBA · Gen 3', spriteSet: 'ruby-sapphire', gradient: ['#b91c1c', '#1d4ed8'], accent: '#1e88e5', mascotIds: [383, 382] },
  'ed0ae63f-80ee-59ce-99f6-d31ca402f5b1': { generation: 3, consoleLabel: 'GBA · Gen 3', spriteSet: 'emerald', gradient: ['#059669', '#064e3b'], accent: '#10b981', mascotIds: [384] },
  '3ae9f868-07ee-5998-86ab-48b18faacfe4': { generation: 3, consoleLabel: 'GBA · Gen 3 Remake', spriteSet: 'firered-leafgreen', gradient: ['#ea580c', '#16a34a'], accent: '#ef6c00', mascotIds: [6, 3] },
  '14058517-0abe-5256-a4b5-534069a965b2': { generation: 4, consoleLabel: 'Nintendo DS · Gen 4', spriteSet: 'diamond-pearl', gradient: ['#3b82f6', '#ec4899'], accent: '#6366f1', mascotIds: [483, 484] },
  '002b52fc-4f25-5d6c-b5b6-829dda75735c': { generation: 4, consoleLabel: 'Nintendo DS · Gen 4', spriteSet: 'platinum', gradient: ['#475569', '#0f172a'], accent: '#94a3b8', mascotIds: [487] },
  '4ae8af93-1e3d-5352-9015-8bb07e6d3ab3': { generation: 4, consoleLabel: 'Nintendo DS · Gen 4 Remake', spriteSet: 'heartgold-soulsilver', gradient: ['#ca8a04', '#475569'], accent: '#c9a227', mascotIds: [250, 249] },
  'e8d20aa4-b789-5fd8-8a5c-577f5fe120b1': { generation: 5, consoleLabel: 'Nintendo DS · Gen 5', spriteSet: 'black-white', gradient: ['#1e293b', '#475569'], accent: '#455a64', mascotIds: [643, 644] },
  '075c34de-a38c-5c9c-a3b2-f665fa969598': { generation: 5, consoleLabel: 'Nintendo DS · Gen 5', spriteSet: 'black-white', gradient: ['#0f172a', '#0284c7'], accent: '#0284c7', mascotIds: [646] },
  'a8153513-2969-57e3-be2b-70dd813bc54a': { generation: 6, consoleLabel: 'Nintendo 3DS · Gen 6', spriteSet: 'x-y', gradient: ['#2563eb', '#dc2626'], accent: '#3949ab', mascotIds: [716, 717] },
  '0fb5ed21-12a9-532f-b960-7e5afcbe0f10': { generation: 6, consoleLabel: 'Nintendo 3DS · Gen 6 Remake', spriteSet: 'x-y', gradient: ['#dc2626', '#0284c7'], accent: '#d81b60', mascotIds: [383, 382] },
  '96a5adb7-3e0c-5bae-9ee0-728cfa8a23ad': { generation: 7, consoleLabel: 'Nintendo 3DS · Gen 7', spriteSet: 'home', gradient: ['#f97316', '#4338ca'], accent: '#fb8c00', mascotIds: [791, 792] },
  '8d3ebda9-d27f-5007-8571-388800f1cb03': { generation: 7, consoleLabel: 'Nintendo 3DS · Gen 7', spriteSet: 'home', gradient: ['#ea580c', '#1e1b4b'], accent: '#f59e0b', mascotIds: [800, 791, 792] },
  'b33a9d18-7b6f-5c32-8558-f73114b1586c': { generation: 7, consoleLabel: 'Switch · Gen 7 Remake', spriteSet: 'home', gradient: ['#eab308', '#92400e'], accent: '#f59e0b', mascotIds: [25, 133] },
  'b04c03fd-a7f3-53fc-80dd-410b17604b05': { generation: 8, consoleLabel: 'Switch · Gen 8', spriteSet: 'home', gradient: ['#06b6d4', '#be123c'], accent: '#00acc1', mascotIds: [888, 889] },
  '2d36f2cb-6638-51de-9b02-3ab141ec0c55': { generation: 8, consoleLabel: 'Switch · Gen 8', spriteSet: 'home', gradient: ['#0f766e', '#1e293b'], accent: '#0d9488', mascotIds: [493] },
  'b3632171-cbd5-54f8-a855-871a8e569659': { generation: 8, consoleLabel: 'Switch · Gen 8 Remake', spriteSet: 'home', gradient: ['#6366f1', '#a855f7'], accent: '#7e57c2', mascotIds: [483, 484] },
  '8f71d58d-78a4-5f96-9ead-0aa789a3a9d2': { generation: 9, consoleLabel: 'Switch · Gen 9', spriteSet: 'home', gradient: ['#dc2626', '#7e22ce'], accent: '#c62828', mascotIds: [1007, 1008] },
  'fe9111a6-dc3a-5212-a2c6-6ae9515c39b5': { generation: 9, consoleLabel: 'Switch · Gen 9', spriteSet: 'home', gradient: ['#0f766e', '#111827'], accent: '#10b981', mascotIds: [718] },
  // Hackroms & Fangames
  'hr-usum-expanded': { generation: 7, consoleLabel: '3DS Hackrom · Gen 7', spriteSet: 'home', gradient: ['#f59e0b', '#312e81'], accent: '#f59e0b', mascotIds: [800, 78] },
  'hr-radical-red': { generation: 3, consoleLabel: 'GBA Hackrom · Gen 3+', spriteSet: 'firered-leafgreen', gradient: ['#b91c1c', '#18181b'], accent: '#dc2626', mascotIds: [6] },
  'hr-renegade-platinum': { generation: 4, consoleLabel: 'DS Hackrom · Gen 4', spriteSet: 'platinum', gradient: ['#334155', '#0f172a'], accent: '#64748b', mascotIds: [487] },
  'hr-blaze-black-2': { generation: 5, consoleLabel: 'DS Hackrom · Gen 5', spriteSet: 'black-white', gradient: ['#0f172a', '#0369a1'], accent: '#0ea5e9', mascotIds: [646] },
  'hr-inclement-emerald': { generation: 3, consoleLabel: 'GBA Hackrom · Gen 3+', spriteSet: 'emerald', gradient: ['#047857', '#064e3b'], accent: '#10b981', mascotIds: [384] },
  'fg-anil': { generation: 9, consoleLabel: 'PC Fangame · Gen 9', spriteSet: 'home', gradient: ['#4338ca', '#1e1b4b'], accent: '#6366f1', mascotIds: [150, 249] },
};

export const VERSION_COVERS: Record<string, string> = {
  // Gen 1
  'dc87ac83-4d2a-52fc-8552-9fa26e0b28aa': '/covers/rojo.webp',
  '032d6134-8fb5-548d-ab1c-e407e5157fae': '/covers/azul.webp',
  'f60f6af2-264d-5f9d-813b-11813cbc5c20': '/covers/amarillo.webp',
  // Gen 2
  'ea622ae5-56e1-5484-a491-a9fc9629ec97': '/covers/oro.webp',
  'f502e852-46d4-5987-8915-81e739245c40': '/covers/plata.webp',
  '6ff94d14-7293-5459-9bd6-25cf842cd0af': '/covers/cristal.webp',
  // Gen 3 + Remakes
  'e4ea4466-ffce-5946-91c2-e909363a84af': '/covers/rubi.png',
  '09b21a14-dd50-57cc-9846-78b0df024251': '/covers/zafiro.png',
  '7d7568bb-0c99-5a55-8b54-2e00dbcbd606': '/covers/esmeralda.png',
  '02efa6d3-a824-5961-a3b0-f48ebfd19a8a': '/covers/rojo-fuego.png',
  '6d754d60-0241-51d4-9c6a-e356f4fcd56f': '/covers/verde-hoja.png',
  // Gen 4 + Remakes
  '4f4619a2-6ca9-558a-ac3e-f578ec23e1cc': '/covers/diamante.png',
  '5614bd45-7e72-538e-b72b-87d2be05e4f2': '/covers/perla.png',
  '1931c8b9-6f68-572d-9354-933874558cd4': '/covers/platino.png',
  '93eb4503-b952-5c5a-bfb5-cf2bf1f7ea2f': '/covers/heartgold.png',
  '82a8f6bf-3090-542d-aaef-3cc94db3a45f': '/covers/soulsilver.png',
  // Gen 5
  'b46dda0e-625b-5d02-b0c5-7941afc77f8c': '/covers/negro.png',
  '26746fe4-4777-582a-b6d5-876a7fce6440': '/covers/blanco.png',
  '5b6adad1-417b-59cf-b7b6-ccde833650c7': '/covers/negro-2.png',
  '2f2b5c4a-3baa-53f0-b56f-71aaafa12dc1': '/covers/blanco-2.png',
  // Gen 6 + Remakes
  '71409406-e58c-5aba-bf67-92c72bb45914': '/covers/x.png',
  '3ea93087-a49a-514c-a097-18425a282da2': '/covers/y.png',
  '0afeafbc-c2e3-5ee9-8ca1-41366b62faa2': '/covers/rubi-omega.png',
  'e4c4110f-654d-5daa-b642-e00ade110809': '/covers/zafiro-alfa.png',
  // Gen 7 + Remakes
  '6ff3ec65-c309-5507-bd04-208fce224e3e': '/covers/sol.png',
  '6cc449c3-4023-5687-a3d3-b21fda696c38': '/covers/luna.png',
  'fcdb3376-1830-52e1-bd5b-6da3ae171cb2': '/covers/ultrasol.png',
  '4c016759-d341-570c-b862-52adede1fa1c': '/covers/ultraluna.png',
  'a7f6eefd-9a88-59de-802a-b8c0a2550faa': '/covers/lets-go-pikachu.webp',
  '9ec265d3-9563-5de5-bcbb-c4ec7048f24a': '/covers/lets-go-eevee.webp',
  // Gen 8 + Remakes
  '06ab55c9-46da-5cc4-89e7-2655ddfe92ad': '/covers/espada.png',
  '55dc3ded-66a8-58cd-b048-0d3a2802a107': '/covers/escudo.png',
  '08f05e41-3aea-5a60-a3e0-ae8e8391d5a5': '/covers/arceus.webp',
  '086a14ec-8d8d-56f9-95e7-ab2cd433219e': '/covers/diamante-brillante.webp',
  'd300c9ce-064b-507a-9bd3-69c9ef60a889': '/covers/perla-reluciente.webp',
  // Gen 9
  '986abcb1-842c-588b-a6b8-c30089038575': '/covers/escarlata.webp',
  '47b29f8e-e940-5ca0-a1a4-4ca4c15ccc33': '/covers/purpura.webp',
  '01a26b8f-7795-5ec1-b94e-6cfb608da277': '/covers/leyendas-za.webp',
  // Hackroms & Fangames
  'hr-usum-expanded-us': '/covers/usum-expanded.png',
  'hr-usum-expanded-um': '/covers/usum-expanded.png',
  'hr-radical-red-v': '/covers/radical-red.webp',
  'hr-renegade-platinum-v': '/covers/renegade-platinum.webp',
  'hr-bb2-vw2-bb': '/covers/blaze-black-2.webp',
  'hr-bb2-vw2-vw': '/covers/blaze-black-2.webp',
  'hr-inclement-emerald-v': '/covers/inclement-emerald.webp',
  'fg-anil-v': '/covers/anil.png',
};

export const GAME_COVERS: Record<string, string> = {
  '055b303b-0560-5c7c-bcc9-2c0f5aec4d05': '/covers/amarillo.webp',
  'd371d498-7aac-51d3-86ac-391786054997': '/covers/cristal.webp',
  'ed0ae63f-80ee-59ce-99f6-d31ca402f5b1': '/covers/esmeralda.png',
  '002b52fc-4f25-5d6c-b5b6-829dda75735c': '/covers/platino.png',
  '2d36f2cb-6638-51de-9b02-3ab141ec0c55': '/covers/arceus.webp',
  'fe9111a6-dc3a-5212-a2c6-6ae9515c39b5': '/covers/leyendas-za.webp',
  'hr-usum-expanded': '/covers/usum-expanded.png',
  'hr-radical-red': '/covers/radical-red.webp',
  'hr-renegade-platinum': '/covers/renegade-platinum.webp',
  'hr-blaze-black-2': '/covers/blaze-black-2.webp',
  'hr-inclement-emerald': '/covers/inclement-emerald.webp',
  'fg-anil': '/covers/anil.png',
};

export function coverUrlFor(versionId?: string | null, gameId?: string | null): string | null {
  if (versionId && VERSION_COVERS[versionId]) return VERSION_COVERS[versionId];
  if (gameId && GAME_COVERS[gameId]) return GAME_COVERS[gameId];
  return null;
}

const DEFAULT_VISUAL: GameVisualMeta = {
  generation: null,
  consoleLabel: 'Hackrom / Fangame',
  spriteSet: 'home',
  gradient: ['#334155', '#0f172a'],
  accent: '#546e7a',
  mascotIds: [25],
};

let gamesSeededPromise: Promise<void> | null = null;

/** Siembra localmente los juegos oficiales y hackroms conocidos si faltan en IndexedDB. */
export function ensureOfficialGames(): Promise<void> {
  if (!gamesSeededPromise) {
    gamesSeededPromise = db
      .transaction('rw', db.game_group, db.game, db.game_version, async () => {
        await db.game_group.bulkPut(OFFICIAL_GAME_GROUPS);
        await db.game.bulkPut(OFFICIAL_GAMES);
        await db.game_version.bulkPut(OFFICIAL_GAME_VERSIONS);
      })
      .catch((err) => {
        gamesSeededPromise = null;
        throw err;
      });
  }
  return gamesSeededPromise;
}

export function normalizeGameKey(raw?: string | null): string {
  return String(raw ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function consoleLabelForGeneration(gen?: number | null): string {
  switch (gen) {
    case 1: return 'Game Boy · Gen 1';
    case 2: return 'GB Color · Gen 2';
    case 3: return 'GBA · Gen 3';
    case 4: return 'Nintendo DS · Gen 4';
    case 5: return 'Nintendo DS · Gen 5';
    case 6: return 'Nintendo 3DS · Gen 6';
    case 7: return 'Nintendo 3DS · Gen 7';
    case 8: return 'Switch · Gen 8';
    case 9: return 'Switch · Gen 9';
    default: return 'Aventura Pokémon';
  }
}

export function spriteSetForGeneration(gen?: number | null): SpriteSet {
  switch (gen) {
    case 1: return 'red-blue';
    case 2: return 'crystal';
    case 3: return 'emerald';
    case 4: return 'platinum';
    case 5: return 'black-white';
    case 6: return 'x-y';
    default: return 'home';
  }
}

export function gameVisualFor(gameId?: string | null, gameName?: string | null): GameVisualMeta {
  if (gameId && GAME_VISUALS[gameId]) return GAME_VISUALS[gameId];
  const inferred = gameName ? inferGameFromText(gameName) : null;
  if (inferred?.gameId && GAME_VISUALS[inferred.gameId]) return GAME_VISUALS[inferred.gameId];
  return DEFAULT_VISUAL;
}

const TEXT_PATTERNS: { test: RegExp; gameId: string; versionId?: string }[] = [
  { test: /\busum\s*expanded\b|\bultra.*expanded\b/, gameId: 'hr-usum-expanded', versionId: 'hr-usum-expanded-us' },
  { test: /\bradical\s*red\b/, gameId: 'hr-radical-red', versionId: 'hr-radical-red-v' },
  { test: /\brenegade\s*platinum\b/, gameId: 'hr-renegade-platinum', versionId: 'hr-renegade-platinum-v' },
  { test: /\b(blaze\s*black\s*2|volt\s*white\s*2)\b/, gameId: 'hr-blaze-black-2', versionId: 'hr-bb2-vw2-bb' },
  { test: /\binclement\s*emerald\b/, gameId: 'hr-inclement-emerald', versionId: 'hr-inclement-emerald-v' },
  { test: /\bpokemon\s*anil\b|\banil\b/, gameId: 'fg-anil', versionId: 'fg-anil-v' },
  { test: /\bultra\s*sol\b|\bultrasol\b|\bultrasun\b/, gameId: '8d3ebda9-d27f-5007-8571-388800f1cb03', versionId: 'fcdb3376-1830-52e1-bd5b-6da3ae171cb2' },
  { test: /\bultra\s*luna\b|\bultraluna\b|\bultramoon\b|\busum\b/, gameId: '8d3ebda9-d27f-5007-8571-388800f1cb03', versionId: '4c016759-d341-570c-b862-52adede1fa1c' },
  { test: /\bsol\b|\bsun\b/, gameId: '96a5adb7-3e0c-5bae-9ee0-728cfa8a23ad', versionId: '6ff3ec65-c309-5507-bd04-208fce224e3e' },
  { test: /\bluna\b|\bmoon\b/, gameId: '96a5adb7-3e0c-5bae-9ee0-728cfa8a23ad', versionId: '6cc449c3-4023-5687-a3d3-b21fda696c38' },
  { test: /\bnegro\s*2\b|\bblack\s*2\b|\bb2w2\b/, gameId: '075c34de-a38c-5c9c-a3b2-f665fa969598', versionId: '5b6adad1-417b-59cf-b7b6-ccde833650c7' },
  { test: /\bblanco\s*2\b|\bwhite\s*2\b/, gameId: '075c34de-a38c-5c9c-a3b2-f665fa969598', versionId: '2f2b5c4a-3baa-53f0-b56f-71aaafa12dc1' },
  { test: /\bnegro\b|\bblack\b/, gameId: 'e8d20aa4-b789-5fd8-8a5c-577f5fe120b1', versionId: 'b46dda0e-625b-5d02-b0c5-7941afc77f8c' },
  { test: /\bblanco\b|\bwhite\b/, gameId: 'e8d20aa4-b789-5fd8-8a5c-577f5fe120b1', versionId: '26746fe4-4777-582a-b6d5-876a7fce6440' },
  { test: /\bheart\s*gold\b|\bheartgold\b|\bhgss\b/, gameId: '4ae8af93-1e3d-5352-9015-8bb07e6d3ab3', versionId: '93eb4503-b952-5c5a-bfb5-cf2bf1f7ea2f' },
  { id: 'ss', test: /\bsoul\s*silver\b|\bsoulsilver\b/, gameId: '4ae8af93-1e3d-5352-9015-8bb07e6d3ab3', versionId: '82a8f6bf-3090-542d-aaef-3cc94db3a45f' } as { test: RegExp; gameId: string; versionId?: string },
  { test: /\bplatino\b|\bplatinum\b/, gameId: '002b52fc-4f25-5d6c-b5b6-829dda75735c', versionId: '1931c8b9-6f68-572d-9354-933874558cd4' },
  { test: /\bdiamante\s*brillante\b/, gameId: 'b3632171-cbd5-54f8-a855-871a8e569659', versionId: '086a14ec-8d8d-56f9-95e7-ab2cd433219e' },
  { test: /\bperla\s*reluciente\b/, gameId: 'b3632171-cbd5-54f8-a855-871a8e569659', versionId: 'd300c9ce-064b-507a-9bd3-69c9ef60a889' },
  { test: /\bdiamante\b|\bdiamond\b/, gameId: '14058517-0abe-5256-a4b5-534069a965b2', versionId: '4f4619a2-6ca9-558a-ac3e-f578ec23e1cc' },
  { test: /\bperla\b|\bpearl\b/, gameId: '14058517-0abe-5256-a4b5-534069a965b2', versionId: '5614bd45-7e72-538e-b72b-87d2be05e4f2' },
  { test: /\brubi\s*omega\b|\bomega\s*ruby\b|\boras\b/, gameId: '0fb5ed21-12a9-532f-b960-7e5afcbe0f10', versionId: '0afeafbc-c2e3-5ee9-8ca1-41366b62faa2' },
  { test: /\bzafiro\s*alfa\b|\balpha\s*sapphire\b/, gameId: '0fb5ed21-12a9-532f-b960-7e5afcbe0f10', versionId: 'e4c4110f-654d-5daa-b642-e00ade110809' },
  { test: /\brojo\s*fuego\b|\bfire\s*red\b|\bfrlg\b/, gameId: '3ae9f868-07ee-5998-86ab-48b18faacfe4', versionId: '02efa6d3-a824-5961-a3b0-f48ebfd19a8a' },
  { test: /\bverde\s*hoja\b|\bleaf\s*green\b/, gameId: '3ae9f868-07ee-5998-86ab-48b18faacfe4', versionId: '6d754d60-0241-51d4-9c6a-e356f4fcd56f' },
  { test: /\besmeralda\b|\bemerald\b/, gameId: 'ed0ae63f-80ee-59ce-99f6-d31ca402f5b1', versionId: '7d7568bb-0c99-5a55-8b54-2e00dbcbd606' },
  { test: /\brubi\b|\bruby\b/, gameId: '3550220d-ab5f-5ee0-88e5-1979c3af7aeb', versionId: 'e4ea4466-ffce-5946-91c2-e909363a84af' },
  { test: /\bzafiro\b|\bsapphire\b/, gameId: '3550220d-ab5f-5ee0-88e5-1979c3af7aeb', versionId: '09b21a14-dd50-57cc-9846-78b0df024251' },
  { test: /\bcristal\b|\bcrystal\b/, gameId: 'd371d498-7aac-51d3-86ac-391786054997', versionId: '6ff94d14-7293-5459-9bd6-25cf842cd0af' },
  { test: /\boro\b|\bgold\b/, gameId: '6be31b45-05ae-5d60-a064-bb2c4cb3391a', versionId: 'ea622ae5-56e1-5484-a491-a9fc9629ec97' },
  { test: /\bplata\b|\bsilver\b/, gameId: '6be31b45-05ae-5d60-a064-bb2c4cb3391a', versionId: 'f502e852-46d4-5987-8915-81e739245c40' },
  { test: /\bamarillo\b|\byellow\b/, gameId: '055b303b-0560-5c7c-bcc9-2c0f5aec4d05', versionId: 'f60f6af2-264d-5f9d-813b-11813cbc5c20' },
  { test: /^x$|\bpokemon\s*x\b|\bxy\b/, gameId: 'a8153513-2969-57e3-be2b-70dd813bc54a', versionId: '71409406-e58c-5aba-bf67-92c72bb45914' },
  { test: /^y$|\bpokemon\s*y\b/, gameId: 'a8153513-2969-57e3-be2b-70dd813bc54a', versionId: '3ea93087-a49a-514c-a097-18425a282da2' },
  { test: /\bespada\b|\bsword\b/, gameId: 'b04c03fd-a7f3-53fc-80dd-410b17604b05', versionId: '06ab55c9-46da-5cc4-89e7-2655ddfe92ad' },
  { test: /\bescudo\b|\bshield\b/, gameId: 'b04c03fd-a7f3-53fc-80dd-410b17604b05', versionId: '55dc3ded-66a8-58cd-b048-0d3a2802a107' },
  { test: /\bescarlata\b|\bscarlet\b/, gameId: '8f71d58d-78a4-5f96-9ead-0aa789a3a9d2', versionId: '986abcb1-842c-588b-a6b8-c30089038575' },
  { test: /\bpurpura\b|\bviolet\b/, gameId: '8f71d58d-78a4-5f96-9ead-0aa789a3a9d2', versionId: '47b29f8e-e940-5ca0-a1a4-4ca4c15ccc33' },
  { test: /\barceus\b/, gameId: '2d36f2cb-6638-51de-9b02-3ab141ec0c55', versionId: '08f05e41-3aea-5a60-a3e0-ae8e8391d5a5' },
  { test: /\bz\s*a\b/, gameId: 'fe9111a6-dc3a-5212-a2c6-6ae9515c39b5', versionId: '01a26b8f-7795-5ec1-b94e-6cfb608da277' },
  { test: /\brojo\b|\bred\b/, gameId: '4e64240a-4743-5737-a0e1-336bd78ecfac', versionId: 'dc87ac83-4d2a-52fc-8552-9fa26e0b28aa' },
  { test: /\bazul\b|\bblue\b/, gameId: '4e64240a-4743-5737-a0e1-336bd78ecfac', versionId: '032d6134-8fb5-548d-ab1c-e407e5157fae' },
];

export interface InferredGame {
  gameId: string;
  gameName: string;
  versionId: string | null;
  versionLabel: string | null;
  generation: number | null;
  consoleLabel: string;
  spriteSet: SpriteSet;
  accent: string;
  coverUrl: string | null;
  mascotIds: number[];
}

/** Intenta deducir el juego oficial o hackrom conocido a partir de texto libre (`pokelocke_game` o título). */
export function inferGameFromText(raw?: string | null): InferredGame | null {
  const norm = normalizeGameKey(raw);
  if (!norm) return null;

  for (const rule of TEXT_PATTERNS) {
    if (rule.test.test(norm)) {
      const game = OFFICIAL_GAMES.find((g) => g.id === rule.gameId);
      const version = rule.versionId
        ? OFFICIAL_GAME_VERSIONS.find((v) => v.id === rule.versionId)
        : undefined;
      if (!game) continue;
      const visual = GAME_VISUALS[game.id] ?? DEFAULT_VISUAL;
      return {
        gameId: game.id,
        gameName: game.name,
        versionId: version?.id ?? null,
        versionLabel: version?.label ?? null,
        generation: visual.generation,
        consoleLabel: visual.consoleLabel,
        spriteSet: visual.spriteSet,
        accent: visual.accent,
        coverUrl: coverUrlFor(version?.id ?? null, game.id),
        mascotIds: visual.mascotIds,
      };
    }
  }
  return null;
}

/**
 * Construye los elementos del carrusel por edición (para lucir cada portada real del Launcher:
 * Pokémon X, Pokémon Y, Zafiro, Blanco, USUM Expanded, etc.).
 * Si un juego agrupa dos versiones bajo una sola portada (p. ej. USUM Expanded o Rojo/Azul), se mantiene en 1 tarjeta.
 */
export function buildEditionCarouselItems(
  games: GameRow[],
  versions: GameVersionRow[],
  groupsById: Map<string, GameGroupRow>,
): CarouselGame[] {
  const rank = (g: { group_id: string | null }) => groupsById.get(g.group_id ?? '')?.sort_order ?? 9999;
  const items: CarouselGame[] = [];

  for (const g of [...games].sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name, 'es'))) {
    const visual = gameVisualFor(g.id, g.name);
    const groupName = groupsById.get(g.group_id ?? '')?.name ?? 'Hackroms y fangames';
    const baseAccent = groupsById.get(g.group_id ?? '')?.theme?.accent ?? visual.accent;
    const gVersions = versions
      .filter((v) => v.game_id === g.id)
      .sort((a, b) => a.sort_order - b.sort_order);

    const versionCovers = gVersions.map((v) => coverUrlFor(v.id, null)).filter((c): c is string => Boolean(c));
    const distinctVersionCovers = new Set(versionCovers);

    // Si cada versión tiene su propia portada real (X vs Y, Blanco vs Negro, etc.), exponemos cada portada por separado
    if (distinctVersionCovers.size > 1) {
      for (const v of gVersions) {
        const cover = coverUrlFor(v.id, g.id);
        const displayName = v.label.startsWith('Pokémon') || v.label.startsWith("Let's Go")
          ? v.label
          : `Pokémon ${v.label}`;
        items.push({
          id: v.id,
          gameId: g.id,
          versionId: v.id,
          name: displayName,
          kind: g.kind,
          coverUrl: cover,
          groupName,
          accent: baseAccent,
          consoleLabel: visual.consoleLabel,
          generation: visual.generation,
          gradient: visual.gradient,
          mascotIds: visual.mascotIds,
          versions: [v.label],
        });
      }
      continue;
    }

    const singleCover = g.cover_url ?? versionCovers[0] ?? coverUrlFor(null, g.id);
    items.push({
      id: g.id,
      gameId: g.id,
      versionId: gVersions.length === 1 ? gVersions[0].id : null,
      name: g.name,
      kind: g.kind,
      coverUrl: singleCover,
      groupName,
      accent: baseAccent,
      consoleLabel: visual.consoleLabel,
      generation: visual.generation,
      gradient: visual.gradient,
      mascotIds: visual.mascotIds,
      versions: gVersions.map((v) => v.label),
    });
  }

  return items;
}
