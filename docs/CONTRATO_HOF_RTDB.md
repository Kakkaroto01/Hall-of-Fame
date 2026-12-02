# Contrato compartido RTDB — Hall of Fame ↔ PokeLocke

> **Proyecto Firebase**: `pokelocke-orion` (Plan Spark — 100 % gratuito, sin Firebase Storage)  
> **Instancia RTDB**: `pokelocke-orion-default-rtdb` (`europe-west1`)

Este contrato amplía `LockeLauncher/shared/CONTRATO_RTDB.md` para integrar **Pokémon Hall of Fame (`hof/`)** con **PokeLocke Android** y **LockeLauncher (Windows)** sin romper ningún nodo existente.

---

## 1. Nodos compartidos (solo lectura / ampliación no destructiva)

| Nodo existente | Uso desde Hall of Fame |
|---|---|
| `/users/{uid}` | Perfil principal (`usuario`, `discriminator`, `friends`, y opcionales `display_name`, `avatar_url`, `role`) |
| `/usernames/{usernameLower}` | Resolución `username → uid` para login y búsqueda de amigos |
| `/user_lockes/{uid}/{lockeId}` | Índice de lockes creados desde la app móvil / launcher; Hall of Fame los importa automáticamente a su vista local |
| `/lockes/{lockeId}` | Metadatos de la partida (`nombre`, `juego`, `creatorUser`, `lastActive`, etc.) |

### Login unificado
- El usuario puede iniciar sesión con su **nombre de usuario** (`freme`) o su **correo completo** (`freme@pokelocke.com`).
- Si el texto no contiene `@`, el cliente lo normaliza a `${usuario.toLowerCase()}@pokelocke.com`.
- No se exige código de invitación para cuentas existentes en `pokelocke-orion`.

---

## 2. Nodos nuevos de Hall of Fame (`/hof/...`)

Para evitar índices complejos en RTDB y aislar permisos por propietario, todas las tablas propias de Hall of Fame se organizan bajo `/hof/{tabla}/{uid}/{rowId}`:

```
/hof
  /locke/{uid}/{lockeId}               # Extensión HoF de un locke (resultado, visibilidad, fechas, game_version_id)
  /pokemon_entry/{uid}/{entryId}       # Fichas individuales de Pokémon (manuales, importadas o enviadas por el launcher)
  /entry_version/{uid}/{entryId}/{seq} # Historial de etapas/evoluciones del ejemplar
  /award/{uid}/{awardId}               # Reconocimientos y medallas otorgadas
  /league_team_member/{uid}/{lockeId}_{entryId} # Titulares del Equipo de la Liga (máx. 6)
  /pvp_match/{uid}/{matchId}           # Combates PvP registrados
  /category/{uid}/{categoryId}         # Categorías personales
  /file_asset/{uid}/{fileId}           # Referencias a copias de .sav / .pk6 en Firebase Storage
  /evidence/{uid}/{evidenceId}         # Evidencias (texto, enlaces, imágenes)
  /friendships/{friendshipId}          # Solicitudes y estados de amistad web (compatible con /users/{uid}/friends)
  /catalog
    /game_group, /game, /game_version, /species, /form
```

---

## 3. Reglas de integración para LockeLauncher (envío por etapas)

### 3.1. Identificador estable de cada ejemplar (`import_fingerprint`)
Cuando `LockeLauncher` extrae un Pokémon del `.sav` (con PKHeX):
- Calcula una huella estable por ejemplar dentro del locke:  
  `import_fingerprint = "pkx:" + sha256(lockeId + ":" + encryptionConstantOrPid + ":" + tid + ":" + sid)` (o el formato compatible con `hof/src/import/pk6.ts`).
- Antes de escribir en `/hof/pokemon_entry/{uid}/`, busca si ya existe una ficha con ese `import_fingerprint` en ese `locke_id`:
  - **Si no existe**: crea nueva ficha con `source: "launcher"`, `visibility: "friends"` (o la del locke), y guarda la versión `seq: 1` (`event: "imported"`) en `/hof/entry_version/{uid}/{entryId}/1`.
  - **Si ya existe**: actualiza **solo campos técnicos** (`form_id`, `level`, `moves`, `stats`, `ivs`, `evs`, `held_item`, `ability`, `nature`, `is_shiny`, `updated_at`, `stage_label`) **sin sobrescribir** campos editoriales (`visibility`, `death_note`, `awards`, `deleted_at`). Si `form_id` cambió, añade un hito con `event: "evolved"` en `/hof/entry_version/{uid}/{entryId}/{nextSeq}`; si cambiaron nivel/movimientos en una nueva etapa, añade `event: "edited"`.

### 3.2. Disparadores de etapa
1. **Automático**: cuando el watcher detecta un guardado estable (`.sav` válido con `ChecksumsValid == true` y nuevo `sha256`) y ocurre un hito:
   - Sube el contador de medallas (`badges > lastBadges`), o
   - Se detecta Hall of Fame / Liga completada, o
   - Cambia la composición del equipo tras un guardado estable.
2. **Manual**: botón «Enviar a Hall of Fame» en `LockeLauncher` (permite indicar etiqueta de etapa opcional, ej. *"Gimnasio 4"* o *"Liga Pokémon"*).

### 3.3. Copia de seguridad del `.sav` en RTDB comprimido (Plan Spark)
Para evitar depender de Cloud Storage (que requiere plan Blaze), las copias de `.sav` se comprimen con **Gzip** (`GZipStream` en .NET / `CompressionStream('gzip')` en navegador) + **Base64** y se guardan en un nodo separado de los metadatos:

- **Binario comprimido**: `/hof/save_blob/{uid}/{fileId}` (solo se descarga bajo demanda al pulsar «Descargar»):
  ```json
  {
    "encoding": "gzip+base64",
    "data": "H4sIAAAAAAAA/...",
    "compressed_bytes": 38420,
    "updated_at": "2026-12-01T23:05:00.000Z"
  }
  ```
- **Deduplicación**: si en `/hof/file_asset/{uid}` ya existe un registro con el mismo `locke_id` y `sha256`, no se vuelve a subir el binario. Límite recomendado: ≤ 2 MB sin comprimir.
- **Metadatos en `/hof/file_asset/{uid}/{fileId}`**:
  ```json
  {
    "id": "uuid",
    "locke_id": "uuid-del-locke",
    "owner_id": "uid",
    "entry_id": null,
    "kind": "save",
    "storage_path": "rtdb:hof/save_blob/{uid}/{fileId}",
    "download_url": null,
    "original_name": "esmeralda.sav",
    "size_bytes": 131072,
    "compressed_bytes": 38420,
    "sha256": "a1b2c3d4...",
    "description": "Etapa: 4 medallas",
    "visibility": "private",
    "created_at": "2026-12-01T23:05:00.000Z",
    "version": 1
  }
  ```

---

## 4. Variables de entorno en `hof/.env`

```env
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=pokelocke-orion.firebaseapp.com
VITE_FIREBASE_DATABASE_URL=https://pokelocke-orion-default-rtdb.europe-west1.firebasedatabase.app
VITE_FIREBASE_PROJECT_ID=pokelocke-orion
VITE_FIREBASE_STORAGE_BUCKET=pokelocke-orion.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```
