import UIKit
import AuthenticationServices
import CryptoKit
import Capacitor

@objc(LevelUpNativeAuthPlugin)
final class LevelUpNativeAuthPlugin: CAPPlugin, CAPBridgedPlugin, ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding {
    let identifier = "LevelUpNativeAuthPlugin"
    let jsName = "LevelUpNativeAuth"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "signInWithApple", returnType: CAPPluginReturnPromise)
    ]

    private var pendingCall: CAPPluginCall?
    private var rawNonce: String?
    private var activeController: ASAuthorizationController?
    private var activeAnchor: UIWindow?
    private var timeout: DispatchWorkItem?

    @objc func signInWithApple(_ call: CAPPluginCall) {
        // Capacitor may dispatch plugin calls off the main queue. Apple presents
        // authentication UI and invokes its delegate on the main queue.
        DispatchQueue.main.async { [weak self] in
            guard let self = self else {
                call.reject("Apple sign-in is unavailable. Please try again.")
                return
            }
            self.beginAppleSignIn(call)
        }
    }

    private func beginAppleSignIn(_ call: CAPPluginCall) {
        guard pendingCall == nil else {
            call.reject("A sign-in request is already open.")
            return
        }
        let window = bridge?.viewController?.viewIfLoaded?.window
            ?? UIApplication.shared.connectedScenes
                .compactMap { $0 as? UIWindowScene }
                .filter { $0.activationState == .foregroundActive }
                .compactMap { $0.keyWindow }
                .first
        guard let window = window else {
            call.reject("Apple sign-in could not open. Return to Level Up and try again.")
            return
        }
        activeAnchor = window
        let nonce = randomNonce()
        rawNonce = nonce
        pendingCall = call
        let request = ASAuthorizationAppleIDProvider().createRequest()
        request.requestedScopes = [.fullName, .email]
        request.nonce = sha256(nonce)
        let controller = ASAuthorizationController(authorizationRequests: [request])
        activeController = controller
        controller.delegate = self
        controller.presentationContextProvider = self
        let timeout = DispatchWorkItem { [weak self, weak controller] in
            guard let self = self, let controller = controller,
                  self.activeController === controller else { return }
            self.finishWithError("Apple sign-in timed out. Please try again.")
        }
        self.timeout = timeout
        DispatchQueue.main.asyncAfter(deadline: .now() + 120, execute: timeout)
        controller.performRequests()
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
        DispatchQueue.main.async { [weak self] in
            self?.completeAuthorization(controller: controller, authorization: authorization)
        }
    }

    private func completeAuthorization(controller: ASAuthorizationController, authorization: ASAuthorization) {
        guard activeController === controller else { return }
        guard let credential = authorization.credential as? ASAuthorizationAppleIDCredential,
              let tokenData = credential.identityToken,
              let identityToken = String(data: tokenData, encoding: .utf8),
              let codeData = credential.authorizationCode,
              let authorizationCode = String(data: codeData, encoding: .utf8),
              let call = pendingCall,
              let nonce = rawNonce else {
            finishWithError("Apple sign-in did not return valid account credentials.")
            return
        }
        let formatter = PersonNameComponentsFormatter()
        let name = credential.fullName.map { formatter.string(from: $0) } ?? ""
        resetAuthorization()
        call.resolve([
            "identityToken": identityToken,
            "authorizationCode": authorizationCode,
            "nonce": nonce,
            "email": credential.email ?? "",
            "name": name,
            "appleUser": credential.user
        ])
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        DispatchQueue.main.async { [weak self] in
            guard let self = self, self.activeController === controller else { return }
            let authError = error as? ASAuthorizationError
            if authError?.code == .canceled {
                self.finishWithError("Apple sign-in was cancelled.")
            } else {
                let code = (error as NSError).code
                self.finishWithError("Apple sign-in could not be completed (Apple error \(code)). Please try again.")
            }
        }
    }

    func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
        // A real foreground window is required before starting the request.
        activeAnchor ?? bridge?.viewController?.view.window ?? ASPresentationAnchor()
    }

    private func finishWithError(_ message: String) {
        let call = pendingCall
        resetAuthorization()
        call?.reject(message)
    }

    private func resetAuthorization() {
        timeout?.cancel()
        timeout = nil
        activeController?.delegate = nil
        activeController?.presentationContextProvider = nil
        activeController = nil
        activeAnchor = nil
        pendingCall = nil
        rawNonce = nil
    }

    private func randomNonce(length: Int = 32) -> String {
        let characters = Array("0123456789ABCDEFGHIJKLMNOPQRSTUVXYZabcdefghijklmnopqrstuvwxyz-._")
        return String((0..<length).map { _ in characters.randomElement()! })
    }

    private func sha256(_ value: String) -> String {
        SHA256.hash(data: Data(value.utf8)).map { String(format: "%02x", $0) }.joined()
    }
}
