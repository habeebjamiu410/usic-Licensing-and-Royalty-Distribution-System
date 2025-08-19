;; Copyright Protection Contract
;; Handles copyright registration, infringement reporting, and dispute resolution

;; Constants
(define-constant CONTRACT-OWNER tx-sender)
(define-constant ERR-NOT-AUTHORIZED (err u500))
(define-constant ERR-COPYRIGHT-NOT-FOUND (err u501))
(define-constant ERR-INVALID-INPUT (err u502))
(define-constant ERR-DISPUTE-NOT-FOUND (err u503))
(define-constant ERR-ALREADY-RESOLVED (err u504))

;; Data Variables
(define-data-var next-copyright-id uint u1)
(define-data-var next-infringement-id uint u1)
(define-data-var next-dispute-id uint u1)

;; Data Maps
(define-map copyright-registrations
  { copyright-id: uint }
  {
    work-id: uint,
    owner: principal,
    registration-hash: (buff 32),
    registration-date: uint,
    expiry-date: uint,
    copyright-type: (string-ascii 20),
    jurisdiction: (string-ascii 50),
    is-active: bool
  }
)

(define-map infringement-reports
  { infringement-id: uint }
  {
    copyright-id: uint,
    reporter: principal,
    infringing-party: (optional principal),
    infringement-type: (string-ascii 30),
    evidence-hash: (buff 32),
    platform: (string-ascii 50),
    reported-at: uint,
    status: (string-ascii 20)
  }
)

(define-map dmca-takedowns
  { infringement-id: uint }
  {
    takedown-notice: (string-ascii 500),
    sent-at: uint,
    response-deadline: uint,
    complied: bool,
    counter-notice: (optional (string-ascii 500))
  }
)

(define-map disputes
  { dispute-id: uint }
  {
    infringement-id: uint,
    disputer: principal,
    dispute-reason: (string-ascii 200),
    evidence-hash: (buff 32),
    created-at: uint,
    resolved-at: (optional uint),
    resolution: (optional (string-ascii 200)),
    resolver: (optional principal)
  }
)

;; Public Functions

;; Register copyright
(define-public (register-copyright (work-id uint) (registration-hash (buff 32)) (copyright-type (string-ascii 20)) (jurisdiction (string-ascii 50)) (duration uint))
  (let ((copyright-id (var-get next-copyright-id)))
    (asserts! (> work-id u0) ERR-INVALID-INPUT)
    (asserts! (> duration u0) ERR-INVALID-INPUT)
    (asserts! (> (len copyright-type) u0) ERR-INVALID-INPUT)

    (map-set copyright-registrations
      { copyright-id: copyright-id }
      {
        work-id: work-id,
        owner: tx-sender,
        registration-hash: registration-hash,
        registration-date: block-height,
        expiry-date: (+ block-height duration),
        copyright-type: copyright-type,
        jurisdiction: jurisdiction,
        is-active: true
      }
    )

    (var-set next-copyright-id (+ copyright-id u1))
    (ok copyright-id)
  )
)

;; Report infringement
(define-public (report-infringement (copyright-id uint) (infringing-party (optional principal)) (infringement-type (string-ascii 30)) (evidence-hash (buff 32)) (platform (string-ascii 50)))
  (let (
    (copyright-reg (unwrap! (map-get? copyright-registrations { copyright-id: copyright-id }) ERR-COPYRIGHT-NOT-FOUND))
    (infringement-id (var-get next-infringement-id))
  )
    (asserts! (is-eq tx-sender (get owner copyright-reg)) ERR-NOT-AUTHORIZED)
    (asserts! (get is-active copyright-reg) ERR-COPYRIGHT-NOT-FOUND)
    (asserts! (>= (get expiry-date copyright-reg) block-height) ERR-COPYRIGHT-NOT-FOUND)

    (map-set infringement-reports
      { infringement-id: infringement-id }
      {
        copyright-id: copyright-id,
        reporter: tx-sender,
        infringing-party: infringing-party,
        infringement-type: infringement-type,
        evidence-hash: evidence-hash,
        platform: platform,
        reported-at: block-height,
        status: "reported"
      }
    )

    (var-set next-infringement-id (+ infringement-id u1))
    (ok infringement-id)
  )
)

;; Issue DMCA takedown notice
(define-public (issue-dmca-takedown (infringement-id uint) (takedown-notice (string-ascii 500)))
  (let ((infringement (unwrap! (map-get? infringement-reports { infringement-id: infringement-id }) ERR-INVALID-INPUT)))
    (asserts! (is-eq tx-sender (get reporter infringement)) ERR-NOT-AUTHORIZED)
    (asserts! (is-eq (get status infringement) "reported") ERR-INVALID-INPUT)

    (map-set dmca-takedowns
      { infringement-id: infringement-id }
      {
        takedown-notice: takedown-notice,
        sent-at: block-height,
        response-deadline: (+ block-height u1008), ;; ~7 days
        complied: false,
        counter-notice: none
      }
    )

    ;; Update infringement status
    (map-set infringement-reports
      { infringement-id: infringement-id }
      (merge infringement { status: "dmca-sent" })
    )

    (ok true)
  )
)

;; File counter-notice
(define-public (file-counter-notice (infringement-id uint) (counter-notice (string-ascii 500)))
  (let (
    (infringement (unwrap! (map-get? infringement-reports { infringement-id: infringement-id }) ERR-INVALID-INPUT))
    (dmca (unwrap! (map-get? dmca-takedowns { infringement-id: infringement-id }) ERR-INVALID-INPUT))
  )
    ;; Allow infringing party or platform to file counter-notice
    (asserts! (<= (get response-deadline dmca) block-height) ERR-INVALID-INPUT)

    (map-set dmca-takedowns
      { infringement-id: infringement-id }
      (merge dmca { counter-notice: (some counter-notice) })
    )

    (map-set infringement-reports
      { infringement-id: infringement-id }
      (merge infringement { status: "counter-notice-filed" })
    )

    (ok true)
  )
)

;; Create dispute
(define-public (create-dispute (infringement-id uint) (dispute-reason (string-ascii 200)) (evidence-hash (buff 32)))
  (let (
    (infringement (unwrap! (map-get? infringement-reports { infringement-id: infringement-id }) ERR-INVALID-INPUT))
    (dispute-id (var-get next-dispute-id))
  )
    (map-set disputes
      { dispute-id: dispute-id }
      {
        infringement-id: infringement-id,
        disputer: tx-sender,
        dispute-reason: dispute-reason,
        evidence-hash: evidence-hash,
        created-at: block-height,
        resolved-at: none,
        resolution: none,
        resolver: none
      }
    )

    (var-set next-dispute-id (+ dispute-id u1))
    (ok dispute-id)
  )
)

;; Resolve dispute
(define-public (resolve-dispute (dispute-id uint) (resolution (string-ascii 200)))
  (let ((dispute (unwrap! (map-get? disputes { dispute-id: dispute-id }) ERR-DISPUTE-NOT-FOUND)))
    (asserts! (is-eq tx-sender CONTRACT-OWNER) ERR-NOT-AUTHORIZED)
    (asserts! (is-none (get resolved-at dispute)) ERR-ALREADY-RESOLVED)

    (map-set disputes
      { dispute-id: dispute-id }
      (merge dispute {
        resolved-at: (some block-height),
        resolution: (some resolution),
        resolver: (some tx-sender)
      })
    )

    (ok true)
  )
)

;; Read-only Functions

;; Get copyright registration
(define-read-only (get-copyright (copyright-id uint))
  (map-get? copyright-registrations { copyright-id: copyright-id })
)

;; Get infringement report
(define-read-only (get-infringement (infringement-id uint))
  (map-get? infringement-reports { infringement-id: infringement-id })
)

;; Get DMCA takedown
(define-read-only (get-dmca-takedown (infringement-id uint))
  (map-get? dmca-takedowns { infringement-id: infringement-id })
)

;; Get dispute
(define-read-only (get-dispute (dispute-id uint))
  (map-get? disputes { dispute-id: dispute-id })
)

;; Check if copyright is valid
(define-read-only (is-copyright-valid (copyright-id uint))
  (match (map-get? copyright-registrations { copyright-id: copyright-id })
    copyright-reg (and
      (get is-active copyright-reg)
      (>= (get expiry-date copyright-reg) block-height)
    )
    false
  )
)

;; Verify ownership
(define-read-only (verify-ownership (copyright-id uint) (claimant principal))
  (match (map-get? copyright-registrations { copyright-id: copyright-id })
    copyright-reg (is-eq (get owner copyright-reg) claimant)
    false
  )
)
