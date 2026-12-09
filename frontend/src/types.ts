export type Area = {
    id: string
    name: string
    description: string | null
    geometry: unknown
    createdAt: string
}

export type Photo = {
    id: string
    originalFilename: string
    contentType: string
    size: number
    createdAt: string
    downloadUrl: string
    containsSnow: boolean | null
    snowAnalysisStatus: 'COMPLETED' | 'NOT_CONFIGURED' | 'FAILED'
}

export type Bid = {
    id: string
    areaId: string
    contractorName: string
    contractorEmail: string
    amount: number | string
    message: string | null
    createdAt: string
}

export type Feedback = {
    type: 'error' | 'success'
    text: string
}

export type View = 'customer' | 'contractor'



