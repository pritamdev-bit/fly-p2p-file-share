interface IconProps {
  size?: number;
}

function Base({
  size = 18,
  children,
}: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export function LogoMark({ size = 30 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect x="1" y="1" width="30" height="30" rx="8" fill="#2f7bff" />
      <g transform="translate(4.204 5.05) scale(0.049774)">
        <path
          fill="#fff"
          d="M 458 80 L 457 80 L 451 74 L 439 67 L 437 67 L 434 65 L 425 62 L 415 60 L 408 49 L 398 38 L 389 31 L 374 23 L 365 20 L 358 19 L 357 18 L 342 17 L 341 16 L 319 17 L 318 18 L 313 18 L 312 19 L 304 20 L 292 24 L 289 26 L 287 26 L 265 38 L 251 49 L 233 68 L 219 89 L 208 111 L 208 113 L 206 116 L 199 137 L 199 140 L 198 141 L 198 144 L 197 145 L 197 148 L 194 157 L 194 162 L 192 166 L 180 168 L 164 175 L 125 203 L 122 204 L 115 209 L 94 219 L 79 224 L 72 225 L 71 226 L 67 226 L 61 228 L 53 228 L 52 229 L 25 229 L 24 228 L 17 228 L 16 227 L 19 232 L 29 242 L 37 248 L 51 255 L 57 257 L 60 257 L 61 258 L 64 258 L 65 259 L 70 259 L 71 260 L 93 260 L 94 259 L 100 259 L 101 258 L 110 257 L 125 252 L 128 250 L 130 250 L 145 242 L 146 243 L 131 257 L 118 266 L 107 272 L 105 272 L 92 278 L 82 280 L 81 281 L 70 282 L 69 283 L 59 283 L 59 284 L 69 291 L 79 296 L 88 299 L 92 299 L 93 300 L 116 300 L 117 299 L 121 299 L 122 298 L 125 298 L 134 295 L 148 288 L 157 282 L 173 266 L 183 251 L 186 244 L 188 242 L 189 243 L 187 253 L 183 265 L 176 279 L 169 289 L 153 305 L 143 312 L 132 318 L 116 323 L 116 324 L 118 324 L 124 327 L 127 327 L 132 329 L 139 329 L 140 330 L 156 329 L 170 324 L 173 325 L 172 326 L 172 330 L 171 331 L 170 338 L 166 350 L 164 353 L 164 355 L 160 362 L 159 366 L 157 368 L 157 370 L 146 387 L 124 410 L 115 417 L 106 422 L 106 423 L 110 423 L 111 424 L 141 424 L 142 423 L 149 423 L 150 422 L 155 422 L 156 421 L 167 419 L 171 417 L 174 417 L 190 410 L 209 397 L 217 389 L 227 376 L 233 365 L 233 363 L 236 358 L 236 356 L 240 347 L 240 344 L 242 340 L 242 337 L 245 328 L 245 324 L 247 318 L 247 313 L 248 312 L 248 307 L 249 306 L 250 292 L 251 291 L 251 283 L 252 282 L 252 275 L 253 274 L 253 266 L 254 265 L 254 257 L 255 256 L 255 249 L 256 248 L 256 241 L 257 240 L 257 232 L 258 231 L 284 231 L 285 230 L 292 230 L 293 229 L 297 229 L 298 228 L 301 228 L 302 227 L 305 227 L 311 225 L 321 220 L 329 214 L 337 206 L 346 193 L 354 176 L 353 175 L 352 176 L 290 176 L 289 175 L 272 175 L 271 176 L 268 175 L 267 176 L 265 174 L 268 159 L 272 148 L 272 145 L 276 136 L 276 134 L 278 131 L 278 129 L 292 103 L 299 94 L 311 82 L 321 75 L 329 71 L 338 68 L 343 68 L 344 67 L 360 67 L 361 68 L 366 68 L 367 69 L 370 69 L 375 72 L 377 72 L 379 74 L 382 75 L 391 83 L 391 85 L 386 91 L 379 104 L 379 106 L 375 114 L 375 117 L 373 121 L 374 121 L 390 107 L 405 97 L 417 91 L 419 91 L 424 88 L 436 84 Z"
        />
      </g>
    </svg>
  );
}

export function ArrowUpIcon({ size = 18 }: IconProps) {
  return (
    <Base size={size}>
      <line x1="12" y1="19" x2="12" y2="5" />
      <polyline points="5 12 12 5 19 12" />
    </Base>
  );
}

export function ArrowDownIcon({ size = 18 }: IconProps) {
  return (
    <Base size={size}>
      <line x1="12" y1="5" x2="12" y2="19" />
      <polyline points="19 12 12 19 5 12" />
    </Base>
  );
}

export function CopyIcon({ size = 18 }: IconProps) {
  return (
    <Base size={size}>
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </Base>
  );
}

export function CheckIcon({ size = 18 }: IconProps) {
  return (
    <Base size={size}>
      <polyline points="20 6 9 17 4 12" />
    </Base>
  );
}

export function AlertIcon({ size = 18 }: IconProps) {
  return (
    <Base size={size}>
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </Base>
  );
}

export function InfoIcon({ size = 18 }: IconProps) {
  return (
    <Base size={size}>
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="16" x2="12" y2="12" />
      <line x1="12" y1="8" x2="12.01" y2="8" />
    </Base>
  );
}

export function FileIcon({ size = 18 }: IconProps) {
  return (
    <Base size={size}>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
    </Base>
  );
}

export function FolderIcon({ size = 18 }: IconProps) {
  return (
    <Base size={size}>
      <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
    </Base>
  );
}

export function LinkIcon({ size = 18 }: IconProps) {
  return (
    <Base size={size}>
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </Base>
  );
}

export function LockIcon({ size = 18 }: IconProps) {
  return (
    <Base size={size}>
      <rect x="3" y="11" width="18" height="11" rx="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </Base>
  );
}

export function ShieldIcon({ size = 18 }: IconProps) {
  return (
    <Base size={size}>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <polyline points="9 12 11 14 15 10" />
    </Base>
  );
}

export function ZapIcon({ size = 18 }: IconProps) {
  return (
    <Base size={size}>
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </Base>
  );
}
