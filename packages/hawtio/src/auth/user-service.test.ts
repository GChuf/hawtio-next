import fetchMock from 'jest-fetch-mock'
import { PUBLIC_USER } from './globals'
import { userService, __testing__ } from './user-service'

describe('UserService', () => {
  beforeEach(() => {
    fetchMock.resetMocks()
  })

  test('userService exists', () => {
    expect(userService).not.toBeNull()
  })

  test('fetch user', async () => {
    // response for fetching /user
    fetchMock.mockResponse('"user1"')

    const userService = new __testing__.UserService()
    await userService.fetchUser()
    await expect(userService.getUsername()).resolves.toBe('user1')
    await expect(userService.isLogin()).resolves.toBe(true)
  })

  test('fail to fetch user', async () => {
    // error response for fetching /user
    fetchMock.mockReject(new Error('Forbidden'))

    const userService = new __testing__.UserService()
    await userService.fetchUser()
    await expect(userService.getUsername()).resolves.toBe(PUBLIC_USER)
    await expect(userService.isLogin()).resolves.toBe(false)
  })

  test('fetch user only once', async () => {
    // response for fetching /user
    fetchMock.mockResponse('"user1"')

    const userService = new __testing__.UserService()
    await userService.fetchUser()
    await userService.fetchUser()
    await expect(userService.getUsername()).resolves.toBe('user1')
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  test('fetch user again after login error', async () => {
    fetchMock.mockResponse('"user1"')

    const userService = new __testing__.UserService()
    let attempt = 0
    userService.addFetchUserHook('user-service-test', async () => {
      attempt++
      return attempt === 1
        ? { isError: true, isIgnore: false, errorMessage: 'error', loginMethod: 'test' }
        : { isError: false, isIgnore: true, loginMethod: 'test' }
    })
    await userService.fetchUser()
    await expect(userService.isLoginError()).resolves.toBe(true)

    await userService.fetchUser()
    expect(attempt).toBe(2)
    await expect(userService.getUsername()).resolves.toBe('user1')
  })

  test('fetch user with a special hook', async () => {
    // response for fetching /user
    fetchMock.mockResponse('"user1"')

    const userService = new __testing__.UserService()
    userService.addFetchUserHook('user-service-test', async resolve => {
      resolve({ username: 'user2', isLogin: true, loginMethod: 'form' })
      return { isError: false, isIgnore: false, loginMethod: 'form' }
    })
    await userService.fetchUser()
    await expect(userService.getUsername()).resolves.toBe('user2')
    await expect(userService.isLogin()).resolves.toBe(true)
  })
})
