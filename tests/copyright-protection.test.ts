import { describe, it, expect, beforeEach } from "vitest"

describe("Copyright Protection Contract", () => {
  let contractState = {
    nextCopyrightId: 1,
    nextInfringementId: 1,
    nextDisputeId: 1,
    copyrightRegistrations: new Map(),
    infringementReports: new Map(),
    dmcaTakedowns: new Map(),
    disputes: new Map(),
  }
  
  beforeEach(() => {
    contractState = {
      nextCopyrightId: 1,
      nextInfringementId: 1,
      nextDisputeId: 1,
      copyrightRegistrations: new Map(),
      infringementReports: new Map(),
      dmcaTakedowns: new Map(),
      disputes: new Map(),
    }
  })
  
  describe("register-copyright", () => {
    it("should register copyright successfully", () => {
      const hash = new ArrayBuffer(32)
      const result = registerCopyright(1, hash, "composition", "US", 365)
      
      expect(result.success).toBe(true)
      expect(result.copyrightId).toBe(1)
      expect(contractState.copyrightRegistrations.has(1)).toBe(true)
      
      const copyright = contractState.copyrightRegistrations.get(1)
      expect(copyright.workId).toBe(1)
      expect(copyright.copyrightType).toBe("composition")
      expect(copyright.isActive).toBe(true)
    })
    
    it("should reject invalid work ID", () => {
      const hash = new ArrayBuffer(32)
      const result = registerCopyright(0, hash, "composition", "US", 365)
      
      expect(result.success).toBe(false)
      expect(result.error).toBe("ERR-INVALID-INPUT")
    })
    
    it("should reject zero duration", () => {
      const hash = new ArrayBuffer(32)
      const result = registerCopyright(1, hash, "composition", "US", 0)
      
      expect(result.success).toBe(false)
      expect(result.error).toBe("ERR-INVALID-INPUT")
    })
    
    it("should reject empty copyright type", () => {
      const hash = new ArrayBuffer(32)
      const result = registerCopyright(1, hash, "", "US", 365)
      
      expect(result.success).toBe(false)
      expect(result.error).toBe("ERR-INVALID-INPUT")
    })
  })
  
  describe("report-infringement", () => {
    beforeEach(() => {
      const hash = new ArrayBuffer(32)
      registerCopyright(1, hash, "composition", "US", 365, "owner")
    })
    
    it("should report infringement successfully", () => {
      const evidenceHash = new ArrayBuffer(32)
      const result = reportInfringement(1, "infringer", "unauthorized-use", evidenceHash, "YouTube", "owner")
      
      expect(result.success).toBe(true)
      expect(result.infringementId).toBe(1)
      expect(contractState.infringementReports.has(1)).toBe(true)
      
      const report = contractState.infringementReports.get(1)
      expect(report.copyrightId).toBe(1)
      expect(report.infringementType).toBe("unauthorized-use")
      expect(report.status).toBe("reported")
    })
    
    it("should reject report from non-owner", () => {
      const evidenceHash = new ArrayBuffer(32)
      const result = reportInfringement(1, "infringer", "unauthorized-use", evidenceHash, "YouTube", "unauthorized")
      
      expect(result.success).toBe(false)
      expect(result.error).toBe("ERR-NOT-AUTHORIZED")
    })
    
    it("should reject report for non-existent copyright", () => {
      const evidenceHash = new ArrayBuffer(32)
      const result = reportInfringement(999, "infringer", "unauthorized-use", evidenceHash, "YouTube", "owner")
      
      expect(result.success).toBe(false)
      expect(result.error).toBe("ERR-COPYRIGHT-NOT-FOUND")
    })
  })
  
  describe("issue-dmca-takedown", () => {
    beforeEach(() => {
      const hash = new ArrayBuffer(32)
      registerCopyright(1, hash, "composition", "US", 365, "owner")
      const evidenceHash = new ArrayBuffer(32)
      reportInfringement(1, "infringer", "unauthorized-use", evidenceHash, "YouTube", "owner")
    })
    
    it("should issue DMCA takedown successfully", () => {
      const result = issueDmcaTakedown(1, "This is a DMCA takedown notice", "owner")
      
      expect(result.success).toBe(true)
      expect(contractState.dmcaTakedowns.has(1)).toBe(true)
      
      const takedown = contractState.dmcaTakedowns.get(1)
      expect(takedown.takedownNotice).toBe("This is a DMCA takedown notice")
      expect(takedown.complied).toBe(false)
      
      const report = contractState.infringementReports.get(1)
      expect(report.status).toBe("dmca-sent")
    })
    
    it("should reject DMCA from non-reporter", () => {
      const result = issueDmcaTakedown(1, "This is a DMCA takedown notice", "unauthorized")
      
      expect(result.success).toBe(false)
      expect(result.error).toBe("ERR-NOT-AUTHORIZED")
    })
  })
  
  describe("file-counter-notice", () => {
    beforeEach(() => {
      const hash = new ArrayBuffer(32)
      registerCopyright(1, hash, "composition", "US", 365, "owner")
      const evidenceHash = new ArrayBuffer(32)
      reportInfringement(1, "infringer", "unauthorized-use", evidenceHash, "YouTube", "owner")
      issueDmcaTakedown(1, "DMCA notice", "owner")
    })
    
    it("should file counter-notice successfully", () => {
      const result = fileCounterNotice(1, "This is a counter-notice")
      
      expect(result.success).toBe(true)
      const takedown = contractState.dmcaTakedowns.get(1)
      expect(takedown.counterNotice).toBe("This is a counter-notice")
      
      const report = contractState.infringementReports.get(1)
      expect(report.status).toBe("counter-notice-filed")
    })
  })
  
  describe("create-dispute", () => {
    beforeEach(() => {
      const hash = new ArrayBuffer(32)
      registerCopyright(1, hash, "composition", "US", 365, "owner")
      const evidenceHash = new ArrayBuffer(32)
      reportInfringement(1, "infringer", "unauthorized-use", evidenceHash, "YouTube", "owner")
    })
    
    it("should create dispute successfully", () => {
      const evidenceHash = new ArrayBuffer(32)
      const result = createDispute(1, "Fair use claim", evidenceHash)
      
      expect(result.success).toBe(true)
      expect(result.disputeId).toBe(1)
      expect(contractState.disputes.has(1)).toBe(true)
      
      const dispute = contractState.disputes.get(1)
      expect(dispute.infringementId).toBe(1)
      expect(dispute.disputeReason).toBe("Fair use claim")
      expect(dispute.resolvedAt).toBeNull()
    })
  })
  
  describe("resolve-dispute", () => {
    beforeEach(() => {
      const hash = new ArrayBuffer(32)
      registerCopyright(1, hash, "composition", "US", 365, "owner")
      const evidenceHash = new ArrayBuffer(32)
      reportInfringement(1, "infringer", "unauthorized-use", evidenceHash, "YouTube", "owner")
      createDispute(1, "Fair use claim", evidenceHash)
    })
    
    it("should resolve dispute successfully", () => {
      const result = resolveDispute(1, "Dispute resolved in favor of copyright owner", "contract-owner")
      
      expect(result.success).toBe(true)
      const dispute = contractState.disputes.get(1)
      expect(dispute.resolution).toBe("Dispute resolved in favor of copyright owner")
      expect(dispute.resolvedAt).not.toBeNull()
      expect(dispute.resolver).toBe("contract-owner")
    })
    
    it("should reject resolution from non-owner", () => {
      const result = resolveDispute(1, "Resolution", "unauthorized")
      
      expect(result.success).toBe(false)
      expect(result.error).toBe("ERR-NOT-AUTHORIZED")
    })
    
    it("should reject resolution of already resolved dispute", () => {
      resolveDispute(1, "First resolution", "contract-owner")
      const result = resolveDispute(1, "Second resolution", "contract-owner")
      
      expect(result.success).toBe(false)
      expect(result.error).toBe("ERR-ALREADY-RESOLVED")
    })
  })
  
  // Mock functions for testing
  function registerCopyright(workId, registrationHash, copyrightType, jurisdiction, duration, caller = "owner") {
    if (workId <= 0) {
      return { success: false, error: "ERR-INVALID-INPUT" }
    }
    if (duration <= 0) {
      return { success: false, error: "ERR-INVALID-INPUT" }
    }
    if (!copyrightType || copyrightType.length === 0) {
      return { success: false, error: "ERR-INVALID-INPUT" }
    }
    
    const copyrightId = contractState.nextCopyrightId
    const currentBlock = Date.now()
    
    contractState.copyrightRegistrations.set(copyrightId, {
      workId,
      owner: caller,
      registrationHash,
      registrationDate: currentBlock,
      expiryDate: currentBlock + duration,
      copyrightType,
      jurisdiction,
      isActive: true,
    })
    
    contractState.nextCopyrightId++
    return { success: true, copyrightId }
  }
  
  function reportInfringement(copyrightId, infringingParty, infringementType, evidenceHash, platform, caller) {
    const copyrightReg = contractState.copyrightRegistrations.get(copyrightId)
    if (!copyrightReg) {
      return { success: false, error: "ERR-COPYRIGHT-NOT-FOUND" }
    }
    if (caller !== copyrightReg.owner) {
      return { success: false, error: "ERR-NOT-AUTHORIZED" }
    }
    if (!copyrightReg.isActive) {
      return { success: false, error: "ERR-COPYRIGHT-NOT-FOUND" }
    }
    if (copyrightReg.expiryDate < Date.now()) {
      return { success: false, error: "ERR-COPYRIGHT-NOT-FOUND" }
    }
    
    const infringementId = contractState.nextInfringementId
    
    contractState.infringementReports.set(infringementId, {
      copyrightId,
      reporter: caller,
      infringingParty,
      infringementType,
      evidenceHash,
      platform,
      reportedAt: Date.now(),
      status: "reported",
    })
    
    contractState.nextInfringementId++
    return { success: true, infringementId }
  }
  
  function issueDmcaTakedown(infringementId, takedownNotice, caller) {
    const infringement = contractState.infringementReports.get(infringementId)
    if (!infringement) {
      return { success: false, error: "ERR-INVALID-INPUT" }
    }
    if (caller !== infringement.reporter) {
      return { success: false, error: "ERR-NOT-AUTHORIZED" }
    }
    if (infringement.status !== "reported") {
      return { success: false, error: "ERR-INVALID-INPUT" }
    }
    
    contractState.dmcaTakedowns.set(infringementId, {
      takedownNotice,
      sentAt: Date.now(),
      responseDeadline: Date.now() + 7 * 24 * 60 * 60 * 1000, // 7 days
      complied: false,
      counterNotice: null,
    })
    
    contractState.infringementReports.set(infringementId, {
      ...infringement,
      status: "dmca-sent",
    })
    
    return { success: true }
  }
  
  function fileCounterNotice(infringementId, counterNotice) {
    const infringement = contractState.infringementReports.get(infringementId)
    const dmca = contractState.dmcaTakedowns.get(infringementId)
    if (!infringement || !dmca) {
      return { success: false, error: "ERR-INVALID-INPUT" }
    }
    
    contractState.dmcaTakedowns.set(infringementId, {
      ...dmca,
      counterNotice,
    })
    
    contractState.infringementReports.set(infringementId, {
      ...infringement,
      status: "counter-notice-filed",
    })
    
    return { success: true }
  }
  
  function createDispute(infringementId, disputeReason, evidenceHash, caller = "disputer") {
    const infringement = contractState.infringementReports.get(infringementId)
    if (!infringement) {
      return { success: false, error: "ERR-INVALID-INPUT" }
    }
    
    const disputeId = contractState.nextDisputeId
    
    contractState.disputes.set(disputeId, {
      infringementId,
      disputer: caller,
      disputeReason,
      evidenceHash,
      createdAt: Date.now(),
      resolvedAt: null,
      resolution: null,
      resolver: null,
    })
    
    contractState.nextDisputeId++
    return { success: true, disputeId }
  }
  
  function resolveDispute(disputeId, resolution, caller) {
    const dispute = contractState.disputes.get(disputeId)
    if (!dispute) {
      return { success: false, error: "ERR-DISPUTE-NOT-FOUND" }
    }
    if (caller !== "contract-owner") {
      return { success: false, error: "ERR-NOT-AUTHORIZED" }
    }
    if (dispute.resolvedAt !== null) {
      return { success: false, error: "ERR-ALREADY-RESOLVED" }
    }
    
    contractState.disputes.set(disputeId, {
      ...dispute,
      resolvedAt: Date.now(),
      resolution,
      resolver: caller,
    })
    
    return { success: true }
  }
})
